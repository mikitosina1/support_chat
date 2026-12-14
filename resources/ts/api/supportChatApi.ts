import api from '@/services/ApiClient';

import type {ChatMessageBroadcast} from '../types/ChatMessage';

export interface ChatRoom {
    id: number;
    reference?: string;
    name: string;
    subject?: string | null;
    customer?: {
        name: string | null;
        lastname: string | null;
        email: string;
        profile_photo: string | null;
    } | null;
    status: 'open' | 'resolved' | 'closed';
    created_at: string;
    updated_at: string;
    has_user_message?: boolean;
}

interface ResourceEnvelope<T> {
    data: T;
}

const BASE_URL = '/api/v1/support-chat';
const ADMIN_BASE_URL = '/api/v1/admin/support-chat';

export async function getCurrentRoom(): Promise<ChatRoom | null> {
    const response = await api.get<ResourceEnvelope<ChatRoom | null>>(`${BASE_URL}/rooms/current`);

    return response.data.data;
}

export async function createRoom(name: string): Promise<ChatRoom> {
    const response = await api.post<ResourceEnvelope<ChatRoom>>(`${BASE_URL}/rooms`, {name});

    return response.data.data;
}

export async function getRoomMessages(roomId: number): Promise<ChatMessageBroadcast[]> {
    const response = await api.get<ResourceEnvelope<ChatMessageBroadcast[]>>(
        `${BASE_URL}/rooms/${roomId}/messages`,
    );

    return response.data.data;
}

export async function sendRoomMessage(
    roomId: number,
    message: string,
): Promise<ChatMessageBroadcast> {
    const response = await api.post<ResourceEnvelope<ChatMessageBroadcast>>(
        `${BASE_URL}/rooms/${roomId}/messages`,
        {message},
    );

    return response.data.data;
}

export async function resolveRoom(roomId: number): Promise<ChatRoom> {
    const response =
        await api.patch<ResourceEnvelope<ChatRoom>>(`${BASE_URL}/rooms/${roomId}/resolve`);

    return response.data.data;
}

export async function getAdminRooms(): Promise<ChatRoom[]> {
    const response = await api.get<ResourceEnvelope<ChatRoom[]>>(`${ADMIN_BASE_URL}/rooms`);

    return response.data.data;
}

export async function getAdminRoomMessages(roomId: number): Promise<ChatMessageBroadcast[]> {
    const response = await api.get<ResourceEnvelope<ChatMessageBroadcast[]>>(
        `${ADMIN_BASE_URL}/rooms/${roomId}/messages`,
    );

    return response.data.data;
}

export async function sendAdminRoomMessage(roomId: number, message: string): Promise<ChatMessageBroadcast> {
    const response = await api.post<ResourceEnvelope<ChatMessageBroadcast>>(
        `${ADMIN_BASE_URL}/rooms/${roomId}/messages`,
        {message},
    );

    return response.data.data;
}

export async function closeAdminRoom(roomId: number): Promise<ChatRoom> {
    const response = await api.patch<ResourceEnvelope<ChatRoom>>(`${ADMIN_BASE_URL}/rooms/${roomId}/close`);

    return response.data.data;
}
