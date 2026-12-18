import { APP_NAME } from '@config';
import type { IEmailContent, IPasswordResetEmail } from '@/types/email.types';
import { emailLayout, escapeHtml } from './email.layout';

export const passwordResetTemplate = (data: IPasswordResetEmail): IEmailContent => {
  const name = escapeHtml(data.name);
  const code = escapeHtml(data.code);

  const subject = `Reset your ${APP_NAME} password`;

  const content = `
    <h1 style="margin:0 0 20px;font-size:24px;line-height:1.3;color:#0f172a;">
      Reset your password
    </h1>

    <p style="margin:0 0 16px;">
      Hi ${name},
    </p>

    <p style="margin:0 0 24px;">
      We received a request to reset your ${escapeHtml(APP_NAME)} password. Use the security code below to continue.
    </p>

    <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
      <tr>
        <td align="center" style="padding:24px;background-color:#f1f5f9;border:1px solid #e2e8f0;border-radius:8px;">
          <span style="font-family:Arial,Helvetica,sans-serif;font-size:32px;font-weight:700;letter-spacing:8px;color:#2563eb;">
            ${code}
          </span>
        </td>
      </tr>
    </table>

    <p style="margin:24px 0 16px;">
      This code expires in <strong>${data.expiresInMinutes} minutes</strong>.
    </p>

    <p style="margin:0 0 16px;">
      Never share this code with anyone.
    </p>

    <p style="margin:0;color:#64748b;font-size:13px;">
      If you did not request a password reset, you can safely ignore this email. Your password will remain unchanged.
    </p>
  `;

  const textContent = `Hi ${data.name},

We received a request to reset your ${APP_NAME} password.

Your password reset code is: ${data.code}

This code expires in ${data.expiresInMinutes} minutes.

Never share this code with anyone.

If you did not request a password reset, you can safely ignore this email. Your password will remain unchanged.`;

  return {
    subject,
    htmlContent: emailLayout({
      subject,
      preheader: 'Use your security code to reset your password.',
      htmlContent: content,
      textContent,
    }),
    textContent,
  };
};