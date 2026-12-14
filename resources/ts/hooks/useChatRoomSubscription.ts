import {useEffect, useRef} from 'react';

import type {ChatMessageBroadcast} from '../types/ChatMessage';
import {subscribeToChatRoom} from '../services/supportChatRealtime';

export default function useChatRoomSubscription(
    roomId: number | null,
    onMessage: (message: ChatMessageBroadcast) => void,
    onError?: (error: unknown) => void,
): void {
    const onMessageRef = useRef(onMessage);
    const onErrorRef = useRef(onError);

    useEffect(() => {
        onMessageRef.current = onMessage;
        onErrorRef.current = onError;
    }, [onMessage, onError]);

    useEffect(() => {
        if (roomId === null) {
            return;
        }

        try {
            return subscribeToChatRoom(
                roomId,
                (message) => onMessageRef.current(message),
                (error) => onErrorRef.current?.(error),
            );
        } catch (error) {
            onErrorRef.current?.(error);
            return;
        }
    }, [roomId]);
}
