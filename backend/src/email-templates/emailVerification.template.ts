import { APP_NAME } from '@config';
import type { IEmailContent, IEmailVerification } from '@/types/email.types';
import { emailLayout, escapeHtml } from './email.layout';

export const emailVerificationTemplate = (data: IEmailVerification): IEmailContent => {
  const name = escapeHtml(data.name);
  const code = escapeHtml(data.code);

  const subject = `Verify your ${APP_NAME} account`;

  const content = `
    <h1 style="margin:0 0 20px;font-size:24px;line-height:1.3;color:#0f172a;">
      Verify your email address
    </h1>

    <p style="margin:0 0 16px;">
      Hi ${name},
    </p>

    <p style="margin:0 0 24px;">
      Welcome to ${escapeHtml(APP_NAME)}! Use the verification code below to confirm your email address and activate your account.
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
      For your security, do not share this code with anyone.
    </p>

    <p style="margin:0;color:#64748b;font-size:13px;">
      If you did not create an account, you can safely ignore this email.
    </p>
  `;

  const textContent = `Hi ${data.name},

Welcome to ${APP_NAME}!

Your email verification code is: ${data.code}

This code expires in ${data.expiresInMinutes} minutes.

Do not share this code with anyone.

If you did not create an account, you can safely ignore this email.`;

  return {
    subject,
    htmlContent: emailLayout({
      subject,
      preheader: 'Verify your email address to activate your account.',
      htmlContent: content,
      textContent,
    }),
    textContent,
  };
};