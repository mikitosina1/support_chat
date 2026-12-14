export interface ChatMessageBroadcast {
    id: number;
    message: string;
    status: 'sent' | 'delivered' | 'read';
    created_at: string;
    updated_at: string;
    user: {
        name: string | null;
        lastname: string | null;
        email: string;
        profile_photo: string | null;
        role: string;
    };
}
