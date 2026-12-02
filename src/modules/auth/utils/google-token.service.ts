import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OAuth2Client } from 'google-auth-library';

import type { AppConfig } from '@/config';

@Injectable()
export class GoogleTokenService {

    private readonly client: OAuth2Client;
    private readonly clientId: string;

    constructor(config: ConfigService<AppConfig, true>) {
        this.clientId = config.get('google.clientId', { infer: true }) ?? '';
        this.client = new OAuth2Client(this.clientId);
    }

    async verify(idToken: string) {
        try {
            const ticket = await this.client.verifyIdToken({
                idToken,
                audience: this.clientId,
            });

            const payload = ticket.getPayload();

            if (!payload?.sub || !payload.email || !payload.email_verified) {
                throw new UnauthorizedException(
                    'Invalid Google account.',
                );
            }

            return {
                googleId: payload.sub,
                email: payload.email,
                name: payload.name ?? 'User'
            };
        } catch {
            throw new UnauthorizedException(
                'Invalid or expired Google ID token.',
            );
        }
    }
}
