export interface EmailLayoutOptions {
	preheader: string;
	badgeLabel: string;
	heading: string;
	greetingName: string;
	introParagraphs: string[];
	ctaLabel: string;
	ctaUrl: string;
	expiryNote: string;
	footerNote: string;
}

export function escapeHtml(value: string): string {
	return value
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#39;');
}

export function buildEmailLayout(options: EmailLayoutOptions): string {
	const safePreheader = escapeHtml(options.preheader);
	const safeBadge = escapeHtml(options.badgeLabel);
	const safeHeading = escapeHtml(options.heading);
	const safeName = escapeHtml(options.greetingName || 'there');
	const safeCtaLabel = escapeHtml(options.ctaLabel);
	const safeCtaUrl = escapeHtml(options.ctaUrl);
	const safeExpiry = escapeHtml(options.expiryNote);
	const safeFooter = escapeHtml(options.footerNote);
	const year = new Date().getFullYear();

	const bodyParagraphs = options.introParagraphs
		.map(
			(paragraph) =>
				`<p style="margin: 0 0 16px 0; font-size: 15px; line-height: 1.65; color: #334155;">${escapeHtml(paragraph)}</p>`,
		)
		.join('\n');

	return `<!DOCTYPE html>
<html lang="en">
<head>
	<meta charset="UTF-8" />
	<meta name="viewport" content="width=device-width, initial-scale=1.0" />
	<title>${safeHeading} — Armoniq</title>
</head>
<body style="margin: 0; padding: 0; background-color: #090b14; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased;">
	<div style="display: none; max-height: 0; overflow: hidden; opacity: 0; mso-hide: all;">
		${safePreheader}
	</div>

	<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width: 100%; border-collapse: collapse; background-color: #090b14;">
		<tr>
			<td align="center" style="padding: 36px 16px;">
				<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width: 600px; width: 100%; border-collapse: collapse; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 20px 50px rgba(0, 0, 0, 0.45);">
					<tr>
						<td style="height: 5px; background-color: #4f46e5; background-image: linear-gradient(90deg, #4f46e5 0%, #7c3aed 52%, #ec4899 100%); font-size: 0; line-height: 0;">&nbsp;</td>
					</tr>

					<tr>
						<td align="center" style="padding: 32px 28px 28px 28px; background-color: #111526; background-image: linear-gradient(145deg, #0d101f 0%, #171c33 58%, #1e163b 100%);">
							<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin: 0 auto 14px auto;">
								<tr>
									<td align="center" style="width: 48px; height: 48px; border-radius: 12px; background-color: #4f46e5; background-image: linear-gradient(135deg, #4f46e5 0%, #7c3aed 55%, #ec4899 100%); color: #ffffff; font-size: 24px; font-weight: 700; line-height: 48px; text-align: center;">
										&#9835;
									</td>
								</tr>
							</table>
							<p style="margin: 0; font-size: 24px; font-weight: 800; letter-spacing: 0.04em; color: #f8fafc;">
								ARMONIQ
							</p>
							<p style="margin: 8px 0 0 0; display: inline-block; padding: 4px 12px; border-radius: 999px; background-color: rgba(99, 102, 241, 0.18); border: 1px solid rgba(129, 140, 248, 0.35); color: #c7d2fe; font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase;">
								${safeBadge}
							</p>
						</td>
					</tr>

					<tr>
						<td style="padding: 36px 32px 28px 32px; background-color: #ffffff;">
							<h1 style="margin: 0 0 14px 0; font-size: 23px; font-weight: 700; line-height: 1.3; color: #0f172a; letter-spacing: -0.02em;">
								${safeHeading}
							</h1>
							<p style="margin: 0 0 16px 0; font-size: 15px; line-height: 1.65; color: #0f172a;">
								Hello <strong>${safeName}</strong>,
							</p>
							${bodyParagraphs}

							<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 26px 0 24px 0;">
								<tr>
									<td align="center">
										<a href="${safeCtaUrl}" target="_blank" rel="noopener noreferrer" style="display: inline-block; padding: 14px 32px; background-color: #4f46e5; background-image: linear-gradient(135deg, #4f46e5 0%, #7c3aed 52%, #ec4899 100%); color: #ffffff; text-decoration: none; font-size: 15px; font-weight: 700; border-radius: 10px; letter-spacing: 0.01em;">
											${safeCtaLabel}
										</a>
									</td>
								</tr>
							</table>

							<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 0 0 20px 0; background-color: #f5f6fb; border: 1px solid #e2e8f0; border-radius: 10px;">
								<tr>
									<td style="padding: 14px 16px;">
										<p style="margin: 0 0 6px 0; font-size: 12px; font-weight: 600; color: #475569;">
											If the button does not work, copy and paste this link into your browser:
										</p>
										<p style="margin: 0; font-size: 12px; line-height: 1.5; word-break: break-all; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;">
											<a href="${safeCtaUrl}" target="_blank" rel="noopener noreferrer" style="color: #4f46e5; text-decoration: underline;">${safeCtaUrl}</a>
										</p>
									</td>
								</tr>
							</table>

							<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #eef2ff; border-left: 3px solid #4f46e5; border-radius: 6px;">
								<tr>
									<td style="padding: 12px 14px; font-size: 13px; line-height: 1.5; color: #312e81;">
										${safeExpiry}
									</td>
								</tr>
							</table>
						</td>
					</tr>

					<tr>
						<td style="padding: 22px 32px; background-color: #f8fafc; border-top: 1px solid #e2e8f0; text-align: center;">
							<p style="margin: 0 0 8px 0; font-size: 12px; line-height: 1.6; color: #64748b;">
								${safeFooter}
							</p>
							<p style="margin: 0; font-size: 11px; color: #94a3b8;">
								&copy; ${year} Armoniq &middot; Music Instruments &amp; Studio Gear
							</p>
						</td>
					</tr>
				</table>
			</td>
		</tr>
	</table>
</body>
</html>`.trim();
}
