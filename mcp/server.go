package mcp

import (
	"bufio"
	"context"
	"crypto/subtle"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"errors"
	"fmt"
	"io"
	"net/http"
	"slices"
	"strings"
)

const (
	ServerName             = "tiara-course-mcp"
	ServerVersion          = "1.0.0"
	DefaultProtocolVersion = "2025-03-26"
)

var supportedProtocolVersions = []string{
	"2025-06-18",
	"2025-03-26",
	"2024-11-05",
}

type Config struct {
	Enabled       bool
	AuthToken     string
	PublicBaseURL string
}

type ConfigSummary struct {
	Enabled         bool   `json:"enabled"`
	HasAuthToken    bool   `json:"has_auth_token"`
	ProtocolVersion string `json:"protocol_version"`
	ToolsCount      int    `json:"tools_count"`
	ResourcesCount  int    `json:"resources_count"`
}

type ToolAnnotations struct {
	Title           string `json:"title,omitempty"`
	ReadOnlyHint    bool   `json:"readOnlyHint"`
	DestructiveHint bool   `json:"destructiveHint"`
	IdempotentHint  bool   `json:"idempotentHint"`
	OpenWorldHint   bool   `json:"openWorldHint"`
}

type Tool struct {
	Name        string          `json:"name"`
	Title       string          `json:"title,omitempty"`
	Description string          `json:"description"`
	InputSchema map[string]any  `json:"inputSchema"`
	Annotations ToolAnnotations `json:"annotations"`
	SourceLabel string          `json:"-"`
	Handler     ToolHandler     `json:"-"`
}

type ToolHandler func(ctx context.Context, args jsontext.Value) (any, error)

type TextContent struct {
	Type string `json:"type"`
	Text string `json:"text"`
}

type ToolResult struct {
	Content           []TextContent `json:"content"`
	StructuredContent any           `json:"structuredContent,omitempty"`
	IsError           bool          `json:"isError,omitempty"`
}

type Resource struct {
	URI         string          `json:"uri"`
	Name        string          `json:"name"`
	Description string          `json:"description"`
	MimeType    string          `json:"mimeType"`
	Reader      ResourceHandler `json:"-"`
}

type ResourceHandler func(ctx context.Context) (string, error)

type ResourceContent struct {
	URI      string `json:"uri"`
	MimeType string `json:"mimeType"`
	Text     string `json:"text"`
}

type PromptArgument struct {
	Name        string `json:"name"`
	Description string `json:"description"`
	Required    bool   `json:"required"`
}

type Prompt struct {
	Name        string           `json:"name"`
	Description string           `json:"description"`
	Arguments   []PromptArgument `json:"arguments,omitempty"`
	Builder     PromptHandler    `json:"-"`
}

type PromptMessage struct {
	Role    string      `json:"role"`
	Content TextContent `json:"content"`
}

type PromptHandler func(ctx context.Context, args map[string]string) ([]PromptMessage, error)

type OpenAITool struct {
	Type     string             `json:"type"`
	Function OpenAIToolFunction `json:"function"`
}

type OpenAIToolFunction struct {
	Name        string         `json:"name"`
	Description string         `json:"description"`
	Parameters  map[string]any `json:"parameters"`
}

type RPCRequest struct {
	JSONRPC string         `json:"jsonrpc"`
	ID      jsontext.Value `json:"id,omitempty"`
	Method  string         `json:"method"`
	Params  jsontext.Value `json:"params,omitempty"`
}

type RPCResponse struct {
	JSONRPC string         `json:"jsonrpc"`
	ID      jsontext.Value `json:"id,omitempty"`
	Result  any            `json:"result,omitempty"`
	Error   *RPCError      `json:"error,omitempty"`
}

type RPCError struct {
	Code    int    `json:"code"`
	Message string `json:"message"`
}

const (
	rpcParseError     = -32700
	rpcInvalidRequest = -32600
	rpcMethodNotFound = -32601
	rpcInvalidParams  = -32602
	rpcInternalError  = -32603
)

type Server struct {
	cfg       Config
	tools     []Tool
	toolMap   map[string]Tool
	resources []Resource
	resMap    map[string]Resource
	prompts   []Prompt
	promptMap map[string]Prompt
}

func NewServer(cfg Config) *Server {
	cfg.AuthToken = strings.TrimSpace(cfg.AuthToken)
	cfg.PublicBaseURL = strings.TrimRight(strings.TrimSpace(cfg.PublicBaseURL), "/")

	s := &Server{
		cfg:       cfg,
		toolMap:   make(map[string]Tool),
		resMap:    make(map[string]Resource),
		promptMap: make(map[string]Prompt),
	}

	s.registerDefaultTools()
	s.registerDefaultResources()
	s.registerDefaultPrompts()

	return s
}

func (s *Server) IsEnabled() bool {
	return s != nil && s.cfg.Enabled
}

func (s *Server) ConfigSummary() ConfigSummary {
	if s == nil {
		return ConfigSummary{}
	}
	return ConfigSummary{
		Enabled:         s.cfg.Enabled,
		HasAuthToken:    s.cfg.AuthToken != "",
		ProtocolVersion: DefaultProtocolVersion,
		ToolsCount:      len(s.tools),
		ResourcesCount:  len(s.resources),
	}
}

func (s *Server) VerifyBearerToken(authHeader string) bool {
	if s == nil || s.cfg.AuthToken == "" {
		return true
	}

	token := strings.TrimSpace(authHeader)
	if !strings.HasPrefix(strings.ToLower(token), "bearer ") {
		return false
	}
	token = strings.TrimSpace(token[7:])
	if token == "" {
		return false
	}

	return subtle.ConstantTimeCompare([]byte(token), []byte(s.cfg.AuthToken)) == 1
}

func (s *Server) Tools() []Tool {
	return slices.Clone(s.tools)
}

func (s *Server) Resources() []Resource {
	return slices.Clone(s.resources)
}

func (s *Server) ToolSourceLabel(name string) string {
	if tool, ok := s.toolMap[name]; ok && tool.SourceLabel != "" {
		return tool.SourceLabel
	}
	return name
}

func (s *Server) OpenAITools() []OpenAITool {
	out := make([]OpenAITool, 0, len(s.tools))
	for _, t := range s.tools {
		out = append(out, OpenAITool{
			Type: "function",
			Function: OpenAIToolFunction{
				Name:        t.Name,
				Description: t.Description,
				Parameters:  t.InputSchema,
			},
		})
	}
	return out
}

func (s *Server) CallTool(ctx context.Context, name string, rawArgs jsontext.Value) (ToolResult, error) {
	tool, ok := s.toolMap[strings.TrimSpace(name)]
	if !ok {
		return ToolResult{
			Content: []TextContent{{Type: "text", Text: fmt.Sprintf("Unknown MCP tool: %s", name)}},
			IsError: true,
		}, fmt.Errorf("mcp: unknown tool %q", name)
	}

	if len(rawArgs) == 0 {
		rawArgs = jsontext.Value("{}")
	}

	data, err := tool.Handler(ctx, rawArgs)
	if err != nil {
		return ToolResult{
			Content: []TextContent{{Type: "text", Text: err.Error()}},
			IsError: true,
		}, nil
	}

	encoded, err := json.Marshal(data)
	if err != nil {
		return ToolResult{
			Content: []TextContent{{Type: "text", Text: "Failed to serialize tool response"}},
			IsError: true,
		}, fmt.Errorf("mcp: encode tool %q result: %w", name, err)
	}

	return ToolResult{
		Content:           []TextContent{{Type: "text", Text: string(encoded)}},
		StructuredContent: data,
	}, nil
}

// HandleJSONRPC processes a single JSON-RPC 2.0 MCP message and returns
// encoded JSON bytes, whether the message was a notification, and an HTTP status.
func (s *Server) HandleJSONRPC(ctx context.Context, rawBody []byte) ([]byte, bool, int) {
	var req RPCRequest
	if err := json.Unmarshal(rawBody, &req); err != nil {
		return marshalRPC(RPCResponse{
			JSONRPC: "2.0",
			Error:   &RPCError{Code: rpcParseError, Message: "Invalid JSON-RPC payload"},
		}), false, http.StatusBadRequest
	}

	if req.JSONRPC != "2.0" || strings.TrimSpace(req.Method) == "" {
		return marshalRPC(RPCResponse{
			JSONRPC: "2.0",
			ID:      req.ID,
			Error:   &RPCError{Code: rpcInvalidRequest, Message: "Invalid JSON-RPC 2.0 request"},
		}), false, http.StatusBadRequest
	}

	isNotification := len(req.ID) == 0 || string(req.ID) == "null"
	if strings.HasPrefix(req.Method, "notifications/") {
		return nil, true, http.StatusAccepted
	}

	resp := s.dispatch(ctx, req)
	if isNotification {
		return nil, true, http.StatusAccepted
	}

	return marshalRPC(resp), false, http.StatusOK
}

// ServeStdio runs the MCP server over newline-delimited JSON-RPC stdin/stdout.
func (s *Server) ServeStdio(ctx context.Context, r io.Reader, w io.Writer) error {
	scanner := bufio.NewScanner(r)
	scanner.Buffer(make([]byte, 0, 64*1024), 1024*1024)

	for scanner.Scan() {
		select {
		case <-ctx.Done():
			return ctx.Err()
		default:
		}

		line := strings.TrimSpace(scanner.Text())
		if line == "" {
			continue
		}

		out, isNotification, _ := s.HandleJSONRPC(ctx, []byte(line))
		if isNotification || len(out) == 0 {
			continue
		}

		if _, err := fmt.Fprintf(w, "%s\n", out); err != nil {
			return err
		}
	}

	if err := scanner.Err(); err != nil && !errors.Is(err, io.EOF) {
		return err
	}
	return nil
}

func (s *Server) dispatch(ctx context.Context, req RPCRequest) RPCResponse {
	switch req.Method {
	case "initialize":
		return s.handleInitialize(req)
	case "ping":
		return RPCResponse{JSONRPC: "2.0", ID: req.ID, Result: map[string]any{}}
	case "tools/list":
		return RPCResponse{JSONRPC: "2.0", ID: req.ID, Result: map[string]any{"tools": s.tools}}
	case "tools/call":
		return s.handleToolCall(ctx, req)
	case "resources/list":
		return RPCResponse{JSONRPC: "2.0", ID: req.ID, Result: map[string]any{"resources": s.resources}}
	case "resources/read":
		return s.handleResourceRead(ctx, req)
	case "prompts/list":
		return RPCResponse{JSONRPC: "2.0", ID: req.ID, Result: map[string]any{"prompts": s.prompts}}
	case "prompts/get":
		return s.handlePromptGet(ctx, req)
	default:
		return RPCResponse{
			JSONRPC: "2.0",
			ID:      req.ID,
			Error:   &RPCError{Code: rpcMethodNotFound, Message: fmt.Sprintf("Method not found: %s", req.Method)},
		}
	}
}

func (s *Server) handleInitialize(req RPCRequest) RPCResponse {
	var params struct {
		ProtocolVersion string `json:"protocolVersion"`
	}
	if len(req.Params) > 0 {
		_ = json.Unmarshal(req.Params, &params)
	}

	version := DefaultProtocolVersion
	if slices.Contains(supportedProtocolVersions, params.ProtocolVersion) {
		version = params.ProtocolVersion
	}

	return RPCResponse{
		JSONRPC: "2.0",
		ID:      req.ID,
		Result: map[string]any{
			"protocolVersion": version,
			"capabilities": map[string]any{
				"tools":     map[string]any{"listChanged": false},
				"resources": map[string]any{"subscribe": false, "listChanged": false},
				"prompts":   map[string]any{"listChanged": false},
			},
			"serverInfo": map[string]any{
				"name":    ServerName,
				"version": ServerVersion,
			},
			"instructions": "Server MCP baca-saja (read-only) untuk Tiara Course. Gunakan tools yang tersedia untuk mengambil data program kursus, jadwal kelas, FAQ, metode pembayaran, testimoni, rekomendasi program, dan status pendaftaran secara akurat tanpa data sensitif.",
		},
	}
}

func (s *Server) handleToolCall(ctx context.Context, req RPCRequest) RPCResponse {
	var params struct {
		Name      string         `json:"name"`
		Arguments jsontext.Value `json:"arguments"`
	}
	if err := json.Unmarshal(req.Params, &params); err != nil || strings.TrimSpace(params.Name) == "" {
		return RPCResponse{
			JSONRPC: "2.0",
			ID:      req.ID,
			Error:   &RPCError{Code: rpcInvalidParams, Message: "Missing or invalid tool call parameters"},
		}
	}

	if _, ok := s.toolMap[params.Name]; !ok {
		return RPCResponse{
			JSONRPC: "2.0",
			ID:      req.ID,
			Error:   &RPCError{Code: rpcInvalidParams, Message: fmt.Sprintf("Unknown tool: %s", params.Name)},
		}
	}

	result, err := s.CallTool(ctx, params.Name, params.Arguments)
	if err != nil {
		return RPCResponse{
			JSONRPC: "2.0",
			ID:      req.ID,
			Error:   &RPCError{Code: rpcInternalError, Message: err.Error()},
		}
	}

	return RPCResponse{JSONRPC: "2.0", ID: req.ID, Result: result}
}

func (s *Server) handleResourceRead(ctx context.Context, req RPCRequest) RPCResponse {
	var params struct {
		URI string `json:"uri"`
	}
	if err := json.Unmarshal(req.Params, &params); err != nil || strings.TrimSpace(params.URI) == "" {
		return RPCResponse{
			JSONRPC: "2.0",
			ID:      req.ID,
			Error:   &RPCError{Code: rpcInvalidParams, Message: "Missing resource uri"},
		}
	}

	res, ok := s.resMap[params.URI]
	if !ok {
		return RPCResponse{
			JSONRPC: "2.0",
			ID:      req.ID,
			Error:   &RPCError{Code: rpcInvalidParams, Message: fmt.Sprintf("Unknown resource URI: %s", params.URI)},
		}
	}

	text, err := res.Reader(ctx)
	if err != nil {
		return RPCResponse{
			JSONRPC: "2.0",
			ID:      req.ID,
			Error:   &RPCError{Code: rpcInternalError, Message: err.Error()},
		}
	}

	return RPCResponse{
		JSONRPC: "2.0",
		ID:      req.ID,
		Result: map[string]any{
			"contents": []ResourceContent{
				{
					URI:      res.URI,
					MimeType: res.MimeType,
					Text:     text,
				},
			},
		},
	}
}

func (s *Server) handlePromptGet(ctx context.Context, req RPCRequest) RPCResponse {
	var params struct {
		Name      string            `json:"name"`
		Arguments map[string]string `json:"arguments"`
	}
	if err := json.Unmarshal(req.Params, &params); err != nil || strings.TrimSpace(params.Name) == "" {
		return RPCResponse{
			JSONRPC: "2.0",
			ID:      req.ID,
			Error:   &RPCError{Code: rpcInvalidParams, Message: "Missing prompt name"},
		}
	}

	prompt, ok := s.promptMap[params.Name]
	if !ok {
		return RPCResponse{
			JSONRPC: "2.0",
			ID:      req.ID,
			Error:   &RPCError{Code: rpcInvalidParams, Message: fmt.Sprintf("Unknown prompt: %s", params.Name)},
		}
	}

	messages, err := prompt.Builder(ctx, params.Arguments)
	if err != nil {
		return RPCResponse{
			JSONRPC: "2.0",
			ID:      req.ID,
			Error:   &RPCError{Code: rpcInternalError, Message: err.Error()},
		}
	}

	return RPCResponse{
		JSONRPC: "2.0",
		ID:      req.ID,
		Result: map[string]any{
			"description": prompt.Description,
			"messages":    messages,
		},
	}
}

func (s *Server) registerTool(tool Tool) {
	tool.Annotations.ReadOnlyHint = true
	tool.Annotations.DestructiveHint = false
	tool.Annotations.IdempotentHint = true
	tool.Annotations.OpenWorldHint = false
	s.tools = append(s.tools, tool)
	s.toolMap[tool.Name] = tool
}

func (s *Server) registerResource(res Resource) {
	s.resources = append(s.resources, res)
	s.resMap[res.URI] = res
}

func (s *Server) registerPrompt(prompt Prompt) {
	s.prompts = append(s.prompts, prompt)
	s.promptMap[prompt.Name] = prompt
}

func (s *Server) publicPath(path string) string {
	if s.cfg.PublicBaseURL == "" {
		return path
	}
	return s.cfg.PublicBaseURL + path
}

func marshalRPC(resp RPCResponse) []byte {
	b, err := json.Marshal(resp)
	if err != nil {
		return []byte(`{"jsonrpc":"2.0","error":{"code":-32603,"message":"Internal serialization error"}}`)
	}
	return b
}
