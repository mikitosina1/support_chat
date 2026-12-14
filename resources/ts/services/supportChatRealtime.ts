/// <reference path="../vite-env.d.ts" />

import Echo from 'laravel-echo';
import Pusher from 'pusher-js';

import type {ChatMessageBroadcast} from '../types/ChatMessage';

let echo: Echo<'reverb'> | null = null;

function createEcho(): Echo<'reverb'> {
    const key = import.meta.env.VITE_REVERB_APP_KEY;
    const host = import.meta.env.VITE_REVERB_HOST;
    const port = Number(import.meta.env.VITE_REVERB_PORT);
    const scheme = import.meta.env.VITE_REVERB_SCHEME;

    if (!key || !host || !Number.isInteger(port) || port < 1) {
        throw new Error('Support chat Reverb settings are missing or invalid.');
    }

    (window as Window & {Pusher?: typeof Pusher}).Pusher = Pusher;

    return new Echo({
        broadcaster: 'reverb',
        key,
        wsHost: host,
        wsPort: port,
        wssPort: port,
        forceTLS: scheme === 'https',
        enabledTransports: ['ws', 'wss'],
        authEndpoint: '/api/broadcasting/auth',
        csrfToken: document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content ?? null,
        auth: {
            headers: {
                'X-Requested-With': 'XMLHttpRequest',
            },
        },
    });
}

export function getSupportChatEcho(): Echo<'reverb'> {
    echo ??= createEcho();

    return echo;
}

export function subscribeToChatRoom(
    roomId: number,
    onMessage: (message: ChatMessageBroadcast) => void,
    onError?: (error: unknown) => void,
): () => void {
    const client = getSupportChatEcho();
    const channelName = `chat.room.${roomId}`;
    const channel = client.private(channelName);

    channel.listen('.new.message', onMessage);

    if (onError) {
        channel.error(onError);
    }

    return () => {
        client.leave(channelName);
    };
}

export function disconnectSupportChatEcho(): void {
    echo?.disconnect();
    echo = null;
}
