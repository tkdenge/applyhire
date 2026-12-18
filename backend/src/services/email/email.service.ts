import { z } from 'zod';

import { BREVO_API_KEY, BREVO_SENDER_EMAIL, BREVO_SENDER_NAME } from '@config';
import type { IEmailService } from '@interfaces/email/IEmailService.interface';
import type { IEmailResult, IEmailVerification, IPasswordResetEmail, ISendEmail } from '@/types/email.types';
import { emailVerificationTemplate } from '../../email-templates/emailVerification.template';
import { passwordResetTemplate } from '../../email-templates/passwordReset.template';
import { logger } from '@utils/logger';

const BREVO_API_URL = 'https://api.brevo.com/v3/smtp/email';
const REQUEST_TIMEOUT_MS = 10000;

const emailResponseSchema = z.object({
  messageId: z.string().min(1),
});

export class EmailService implements IEmailService {
  private validateConfiguration(): void {
    if (!BREVO_API_KEY || !BREVO_SENDER_EMAIL || !BREVO_SENDER_NAME) {
      throw new Error('Email service is not configured');
    }
  }

  public async sendEmail(data: ISendEmail): Promise<IEmailResult> {
    this.validateConfiguration();

    try {
      const response = await fetch(BREVO_API_URL, {
        method: 'POST',
        headers: {
          accept: 'application/json',
          'content-type': 'application/json',
          'api-key': BREVO_API_KEY,
        },
        body: JSON.stringify({
          sender: {
            name: BREVO_SENDER_NAME,
            email: BREVO_SENDER_EMAIL,
          },
          to: data.to,
          subject: data.subject,
          htmlContent: data.htmlContent,
          textContent: data.textContent,
        }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });

      if (!response.ok) {
        logger.error(`Email provider rejected request: HTTP ${response.status}`);

        throw new Error('Email provider rejected request');
      }

      const result = emailResponseSchema.parse(await response.json());

      logger.info('Transactional email accepted by provider');

      return result;
    } catch (error: unknown) {
      const errorName = error instanceof Error ? error.name : 'UnknownError';

      logger.error(`Email delivery request failed: ${errorName}`);

      throw new Error('Unable to send email. Please try again later.', { cause: error });
    }
  }

  public async sendEmailVerification(data: IEmailVerification): Promise<IEmailResult> {
    const template = emailVerificationTemplate(data);

    return this.sendEmail({
      to: [{ email: data.email, name: data.name }],
      ...template,
    });
  }

  public async sendPasswordReset(data: IPasswordResetEmail): Promise<IEmailResult> {
    const template = passwordResetTemplate(data);

    return this.sendEmail({
      to: [{ email: data.email, name: data.name }],
      ...template,
    });
  }
}