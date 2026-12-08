package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createLandingContentsTable(ctx context.Context) error {
	return schema.Create(ctx, "landing_contents", func(table *schema.Blueprint) {
		table.ID()
		table.String("hero_badge")
		table.String("hero_title")
		table.Text("hero_subtitle")
		table.String("hero_cta_primary")
		table.String("hero_cta_secondary")
		table.String("hero_image_url")
		table.String("stat_1_value")
		table.String("stat_1_label")
		table.String("stat_2_value")
		table.String("stat_2_label")
		table.String("stat_3_value")
		table.String("stat_3_label")
		table.String("about_title")
		table.Text("about_description")
		table.String("about_image_url")
		table.String("programs_title")
		table.Text("programs_subtitle")
		table.String("cta_title")
		table.Text("cta_subtitle")
		table.String("cta_button")
		table.String("contact_whatsapp")
		table.String("contact_email")
		table.String("footer_tagline")
		table.Timestamps()
	})
}
