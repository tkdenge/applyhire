import { Token } from 'typedi';
import type { IEmailResult, IEmailVerification, IPasswordResetEmail, ISendEmail } from '@/types/email.types';

export interface IEmailService {
  sendEmail(data: ISendEmail): Promise<IEmailResult>;
  sendEmailVerification(data: IEmailVerification): Promise<IEmailResult>;
  sendPasswordReset(data: IPasswordResetEmail): Promise<IEmailResult>;
}

export const EMAIL_SERVICE_TOKEN = new Token<IEmailService>('IEmailService');