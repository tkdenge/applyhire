import { APP_NAME } from '@config';
import type { IEmailLayout } from '@/types/email.types';

export const escapeHtml = (value: string): string => {
  return value.replace(/[&<>"']/g, character => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };

    return entities[character] ?? character;
  });
};

export const emailLayout = (data: IEmailLayout): string => {
  const appName = escapeHtml(APP_NAME);
  const subject = escapeHtml(data.subject);
  const preheader = escapeHtml(data.preheader);
  const year = new Date().getFullYear();

  return `
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>${subject}</title>
      </head>

      <body style="margin:0;padding:0;background-color:#f8fafc;font-family:Arial,Helvetica,sans-serif;color:#0f172a;">

        <div style="display:none;max-height:0;overflow:hidden;opacity:0;">
          ${preheader}
        </div>

        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f8fafc;">
          <tr>
            <td align="center" style="padding:40px 16px;">

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:12px;">

                <tr>
                  <td style="padding:28px 32px;border-bottom:1px solid #e2e8f0;">
                    <span style="font-size:26px;font-weight:700;color:#0f172a;">
                      ${appName}
                    </span>
                  </td>
                </tr>

                <tr>
                  <td style="padding:32px;font-size:15px;line-height:1.7;color:#334155;">
                    ${data.htmlContent}
                  </td>
                </tr>

                <tr>
                  <td style="padding:24px 32px;background-color:#f8fafc;border-top:1px solid #e2e8f0;border-radius:0 0 12px 12px;">
                    <p style="margin:0 0 8px;font-size:13px;font-weight:600;color:#0f172a;">
                      ${appName}
                    </p>

                    <p style="margin:0 0 12px;font-size:12px;color:#64748b;">
                      Think, plan and track all in one place.
                    </p>

                    <p style="margin:0;font-size:11px;color:#64748b;">
                      &copy; ${year} ${appName}. All rights reserved.
                    </p>
                  </td>
                </tr>

              </table>

              <p style="max-width:480px;margin:24px auto 0;font-size:12px;line-height:1.6;color:#64748b;">
                This is an automated email. Please do not reply directly to this message.
              </p>

            </td>
          </tr>
        </table>

      </body>
    </html>
  `;
};