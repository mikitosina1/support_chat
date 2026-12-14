import {useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type SubmitEvent} from 'react';
import {Check, CircleHelp, Inbox, LoaderCircle, MessageSquare, RefreshCw, Search, Send, X} from 'lucide-react';
import axios from 'axios';

import {useAuth} from '@/app/providers/AuthProvider';
import BootstrapService from '@/services/BootstrapService';

import {closeAdminRoom, getAdminRoomMessages, getAdminRooms, sendAdminRoomMessage, type ChatRoom} from '../../api/supportChatApi';
import useChatRoomSubscription from '../../hooks/useChatRoomSubscription';
import type {ChatMessageBroadcast} from '../../types/ChatMessage';
import type {SupportChatTranslations} from '../../types/SupportChatTranslations';

import './SupportChatAdminPage.scss';

type RoomFilter = 'all' | 'open' | 'resolved' | 'closed';

function mergeMessages(current: ChatMessageBroadcast[], incoming: ChatMessageBroadcast[]): ChatMessageBroadcast[] {
    const byId = new Map(current.map((message) => [message.id, message]));
    incoming.forEach((message) => byId.set(message.id, message));

    return [...byId.values()].sort((first, second) => first.id - second.id);
}

function getErrorMessage(error: unknown, fallback: string): string {
    if (axios.isAxiosError(error)) {
        const response = error.response?.data as {message?: string; errors?: Record<string, string[]>} | undefined;

        return response?.errors
            ? Object.values(response.errors).flat()[0] ?? fallback
            : response?.message ?? fallback;
    }

    return fallback;
}

function isAdmin(role: string): boolean {
    const normalized = role.toLocaleLowerCase();

    return normalized.includes('admin') || normalized.includes('админ');
}

function isAdminMessage(message: ChatMessageBroadcast): boolean {
    return isAdmin(message.user.role);
}

function formatUpdatedAt(value: string): string {
    const date = new Date(value);

    return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
    }).format(date);
}

export default function SupportChatAdminPage() {
    const {user, isLoading: isAuthLoading} = useAuth();
    const translations = useMemo(
        () => BootstrapService.getModules()['supportchat'] as unknown as SupportChatTranslations,
        [],
    );
    const [rooms, setRooms] = useState<ChatRoom[]>([]);
    const [selectedRoomId, setSelectedRoomId] = useState<number | null>(null);
    const [messages, setMessages] = useState<ChatMessageBroadcast[]>([]);
    const [filter, setFilter] = useState<RoomFilter>('open');
    const [search, setSearch] = useState('');
    const [draft, setDraft] = useState('');
    const [isRoomsLoading, setIsRoomsLoading] = useState(true);
    const [isMessagesLoading, setIsMessagesLoading] = useState(false);
    const [isSending, setIsSending] = useState(false);
    const [isClosing, setIsClosing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [connectionError, setConnectionError] = useState(false);
    const bottomRef = useRef<HTMLDivElement>(null);

    const selectedRoom = rooms.find((room) => room.id === selectedRoomId) ?? null;

    const loadRooms = useCallback(async (showLoading = false) => {
        if (showLoading) setIsRoomsLoading(true);

        try {
            const result = await getAdminRooms();
            setRooms(result);
            setError(null);
            setSelectedRoomId((current) => current && result.some((room) => room.id === current)
                ? current
                : result[0]?.id ?? null);
        } catch (requestError) {
            setError(getErrorMessage(requestError, translations.load_error));
        } finally {
            if (showLoading) setIsRoomsLoading(false);
        }
    }, [translations.load_error]);

    useEffect(() => {
        void loadRooms(true);
        const interval = window.setInterval(() => void loadRooms(), 30_000);

        return () => window.clearInterval(interval);
    }, [loadRooms]);

    useEffect(() => {
        if (selectedRoomId === null) {
            setMessages([]);
            return;
        }

        let isCurrent = true;
        setIsMessagesLoading(true);
        setMessages([]);

        getAdminRoomMessages(selectedRoomId)
            .then((history) => {
                if (isCurrent) setMessages((existing) => mergeMessages(existing, history));
            })
            .catch((requestError: unknown) => {
                if (isCurrent) setError(getErrorMessage(requestError, translations.load_error));
            })
            .finally(() => {
                if (isCurrent) setIsMessagesLoading(false);
            });

        return () => { isCurrent = false; };
    }, [selectedRoomId, translations.load_error]);

    const onMessage = useCallback((message: ChatMessageBroadcast) => {
        setMessages((existing) => mergeMessages(existing, [message]));
        setRooms((existing) => existing
            .map((room) => room.id === selectedRoomId
                ? {
                    ...room,
                    updated_at: new Date().toISOString(),
                    ...(!isAdminMessage(message)
                        ? {has_user_message: true, subject: room.subject || message.message}
                        : {}),
                }
                : room)
            .sort((first, second) => new Date(second.updated_at).getTime() - new Date(first.updated_at).getTime()));
        setConnectionError(false);
    }, [selectedRoomId]);

    const onRealtimeError = useCallback(() => setConnectionError(true), []);
    useChatRoomSubscription(selectedRoomId, onMessage, onRealtimeError);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({behavior: 'smooth', block: 'end'});
    }, [messages]);

    const visibleRooms = useMemo(() => {
        const query = search.trim().toLocaleLowerCase();

        return rooms.filter((room) => (filter === 'all' || room.status === filter)
            && (!query || `${room.subject ?? ''} ${room.customer?.name ?? ''} ${room.customer?.lastname ?? ''} ${room.customer?.email ?? ''} ${room.reference ?? ''}`.toLocaleLowerCase().includes(query)));
    }, [filter, rooms, search]);

    const roomCounts = useMemo(() => ({
        all: rooms.length,
        open: rooms.filter((room) => room.status === 'open').length,
        resolved: rooms.filter((room) => room.status === 'resolved').length,
        closed: rooms.filter((room) => room.status === 'closed').length,
    }), [rooms]);

    const sendMessage = async (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!selectedRoom || selectedRoom.status !== 'open' || !draft.trim() || isSending) return;

        setIsSending(true);
        setError(null);
        try {
            const sent = await sendAdminRoomMessage(selectedRoom.id, draft.trim());
            setMessages((existing) => mergeMessages(existing, [sent]));
            setDraft('');
            void loadRooms();
        } catch (requestError) {
            setError(getErrorMessage(requestError, translations.send_error));
        } finally {
            setIsSending(false);
        }
    };

    const closeRoom = async () => {
        if (!selectedRoom || selectedRoom.status === 'closed' || isClosing) return;

        setIsClosing(true);
        setError(null);
        try {
            const updated = await closeAdminRoom(selectedRoom.id);
            setRooms((existing) => existing.map((room) => room.id === updated.id ? {...room, ...updated} : room));
        } catch (requestError) {
            setError(getErrorMessage(requestError, translations.close_error));
        } finally {
            setIsClosing(false);
        }
    };

    const handleInputKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
        if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            event.currentTarget.form?.requestSubmit();
        }
    };

    if (isAuthLoading) return <div className="support-chat-admin__loading"><LoaderCircle className="support-chat-admin__spinner"/></div>;
    if (!user || !isAdmin(user.role ?? '')) {
        return <main className="support-chat-admin"><section className="support-chat-admin__access"><CircleHelp/><h1>{translations.admin_title}</h1><p>{translations.admin_required}</p></section></main>;
    }

    return (
        <main className="support-chat-admin">
            <header className="support-chat-admin__page-header">
                <div>
                    <span className="support-chat-admin__eyebrow">{translations.s_chat}</span>
                    <h1>{translations.admin_title}</h1>
                    <p>{translations.admin_subtitle}</p>
                </div>
                <button className="support-chat-admin__refresh" type="button" onClick={() => void loadRooms(true)} disabled={isRoomsLoading}>
                    <RefreshCw size={17} className={isRoomsLoading ? 'support-chat-admin__spinner' : ''}/>
                    <span>{translations.refresh}</span>
                </button>
            </header>

            {error && <div className="support-chat-admin__alert" role="alert"><span>{error}</span><button type="button" onClick={() => setError(null)} aria-label={translations.dismiss}><X size={17}/></button></div>}

            <section className="support-chat-admin__workspace" aria-label={translations.rooms}>
                <aside className="support-chat-admin__queue">
                    <div className="support-chat-admin__queue-heading">
                        <div><h2>{translations.rooms}</h2><span>{rooms.length}</span></div>
                        <label className="support-chat-admin__search">
                            <Search size={16}/>
                            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={translations.search_rooms}/>
                        </label>
                    </div>

                    <div className="support-chat-admin__filters" role="tablist" aria-label={translations.rooms}>
                        {(['open', 'all', 'resolved', 'closed'] as RoomFilter[]).map((item) => {
                            const title = item === 'all' ? translations.all_rooms : item === 'open' ? translations.open_rooms : item === 'resolved' ? translations.resolved_rooms : translations.closed_rooms;
                            return <button key={item} type="button" role="tab" aria-selected={filter === item} onClick={() => setFilter(item)}>{title}<span>{roomCounts[item]}</span></button>;
                        })}
                    </div>

                    <div className="support-chat-admin__room-list">
                        {isRoomsLoading && rooms.length === 0 && <div className="support-chat-admin__empty"><LoaderCircle className="support-chat-admin__spinner"/><span>{translations.loading}</span></div>}
                        {!isRoomsLoading && rooms.length === 0 && <div className="support-chat-admin__empty"><Inbox/><span>{translations.no_rooms}</span></div>}
                        {rooms.length > 0 && visibleRooms.length === 0 && <div className="support-chat-admin__empty"><Search/><span>{translations.no_filtered_rooms}</span></div>}
                        {visibleRooms.map((room) => (
                            <button
                                className={`support-chat-admin__room ${selectedRoomId === room.id ? 'support-chat-admin__room--selected' : ''}`}
                                key={room.id}
                                type="button"
                                onClick={() => {setSelectedRoomId(room.id); setError(null);}}
                                aria-current={selectedRoomId === room.id ? 'true' : undefined}
                            >
                                <span className="support-chat-admin__room-icon"><MessageSquare size={18}/></span>
                                <span className="support-chat-admin__room-info">
                                    <strong title={room.subject || translations.new_conversation}>{room.subject || translations.new_conversation}</strong>
                                    <small>{room.customer?.email || translations.unknown_customer}</small>
                                    <small>{room.reference || translations.unknown_reference} · {formatUpdatedAt(room.updated_at)}</small>
                                </span>
                                <span className={`support-chat-admin__status support-chat-admin__status--${room.status}`}>{room.status === 'open' ? translations.status_open : room.status === 'resolved' ? translations.status_resolved : translations.status_closed}</span>
                            </button>
                        ))}
                    </div>
                </aside>

                <section className="support-chat-admin__conversation" aria-label={selectedRoom?.subject || selectedRoom?.reference || translations.select_room}>
                    {selectedRoom ? <>
                        <header className="support-chat-admin__conversation-header">
                            <div className="support-chat-admin__conversation-avatar"><MessageSquare size={20}/></div>
                            <div className="support-chat-admin__conversation-title">
                                <h2 title={selectedRoom.subject || translations.new_conversation}>{selectedRoom.subject || translations.new_conversation}</h2>
                                <p>{selectedRoom.customer?.email || translations.unknown_customer} <span>·</span> {selectedRoom.reference || translations.unknown_reference} <span>·</span> {formatUpdatedAt(selectedRoom.created_at)}</p>
                            </div>
                            <span className={`support-chat-admin__status support-chat-admin__status--${selectedRoom.status}`}>{selectedRoom.status === 'open' ? translations.status_open : selectedRoom.status === 'resolved' ? translations.status_resolved : translations.status_closed}</span>
                            {selectedRoom.status !== 'closed' && <button className="support-chat-admin__close-room" type="button" onClick={() => void closeRoom()} disabled={isClosing || !selectedRoom.has_user_message} title={!selectedRoom.has_user_message ? translations.close_requires_question : undefined}><Check size={16}/>{isClosing ? translations.closing : translations.close_room}</button>}
                        </header>
                        <div className="support-chat-admin__messages" aria-live="polite" aria-relevant="additions text">
                            {isMessagesLoading && <div className="support-chat-admin__empty"><LoaderCircle className="support-chat-admin__spinner"/><span>{translations.loading}</span></div>}
                            {!isMessagesLoading && messages.length === 0 && <div className="support-chat-admin__empty"><MessageSquare/><span>{translations.empty_conversation}</span></div>}
                            {messages.map((message) => {
                                const staffMessage = isAdminMessage(message);
                                const sender = [message.user.name, message.user.lastname].filter(Boolean).join(' ') || message.user.email;
                                return <article className={`support-chat-admin__message ${staffMessage ? 'support-chat-admin__message--staff' : ''}`} key={message.id}>
                                    <div className="support-chat-admin__message-meta"><strong>{staffMessage ? translations.admin_sender : sender}</strong><time>{message.created_at}</time></div>
                                    <p>{message.message}</p>
                                </article>;
                            })}
                            <div ref={bottomRef}/>
                        </div>
                        {connectionError && <p className="support-chat-admin__connection" role="status">{translations.connection_lost}</p>}
                        <form className="support-chat-admin__composer" onSubmit={sendMessage}>
                            <textarea value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={handleInputKeyDown} maxLength={2000} rows={2} placeholder={selectedRoom.status === 'open' ? translations.reply_placeholder : translations.room_not_open} disabled={selectedRoom.status !== 'open' || isSending}/>
                            <button type="submit" aria-label={translations.send} disabled={selectedRoom.status !== 'open' || !draft.trim() || isSending}>{isSending ? <LoaderCircle size={19} className="support-chat-admin__spinner"/> : <Send size={19}/>}<span>{translations.send}</span></button>
                        </form>
                    </> : <div className="support-chat-admin__select-room"><span><Inbox size={25}/></span><h2>{translations.select_room}</h2><p>{translations.select_room_body}</p></div>}
                </section>
            </section>
        </main>
    );
}
