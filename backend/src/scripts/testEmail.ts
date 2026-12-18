import 'reflect-metadata';

import { z } from 'zod';

import { OTP_EXPIRY_MINUTES } from '@config';
import { EmailService } from '@services/email/email.service';
import { OTPUtils } from '@utils/otp.utils';
import { logger } from '@utils/logger';

const testEmail = async (): Promise<void> => {
  try {
    const recipient = z.email().parse(process.argv[2]);

    const emailService = new EmailService();
    const { code } = OTPUtils.generateOTP();

    logger.info('Testing email verification delivery');

    const result = await emailService.sendEmailVerification({
      email: recipient,
      name: 'ApplyHire Developer',
      code,
      expiresInMinutes: OTP_EXPIRY_MINUTES,
    });

    logger.info(`Email accepted by provider: ${result.messageId}`);
    logger.info('Email infrastructure test passed');
  } catch (error: unknown) {
    const errorName = error instanceof Error ? error.name : 'UnknownError';

    logger.error(`Email infrastructure test failed: ${errorName}`);

    process.exitCode = 1;
  }
};

void testEmail();