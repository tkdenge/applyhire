export interface IEmailRecipient {
  email: string;
  name?: string;
}

export interface IEmailContent {
  subject: string;
  htmlContent: string;
  textContent: string;
}

export interface ISendEmail extends IEmailContent {
  to: IEmailRecipient[];
}

export interface IEmailResult {
  messageId: string;
}

export interface IEmailVerification {
  email: string;
  name: string;
  code: string;
  expiresInMinutes: number;
}

export interface IPasswordResetEmail {
  email: string;
  name: string;
  code: string;
  expiresInMinutes: number;
}

export interface IEmailLayout extends IEmailContent {
  preheader: string;
}