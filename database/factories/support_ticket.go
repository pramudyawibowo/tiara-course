package factories

import (
	"fmt"

	"go.laravel.com/factory"

	"app/models"
)

var SupportTicket = factory.New(func(fake *factory.Faker) models.SupportTicket {
	return models.SupportTicket{
		TicketCode:  fmt.Sprintf("TK-2026-%04d", fake.Number(1000, 9999)),
		Type:        models.TicketTypeSupport,
		Category:    models.TicketCategoryGeneral,
		Priority:    models.TicketPriorityNormal,
		Subject:     fake.Sentence(),
		Description: fake.Paragraph(),
		Status:      models.TicketStatusOpen,
	}
})
