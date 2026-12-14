import {useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent} from 'react';
import {CheckCircle2, Headphones, LoaderCircle, MessageCircle, RotateCcw, Send, X} from 'lucide-react';
import axios from 'axios';

import {useAuth} from '@/app/providers/AuthProvider';
import BootstrapService from '@/services/BootstrapService';

import {getCurrentRoom, getRoomMessages, resolveRoom, sendRoomMessage, type ChatRoom} from '../api/supportChatApi';
import useChatRoomSubscription from '../hooks/useChatRoomSubscription';
import type {ChatMessageBroadcast} from '../types/ChatMessage';
import type {SupportChatTranslations} from '../types/SupportChatTranslations';

import './SupportChatWidget.scss';

function mergeMessages(
    current: ChatMessageBroadcast[],
    incoming: ChatMessageBroadcast[],
): ChatMessageBroadcast[] {
    const messagesById = new Map(current.map((message) => [message.id, message]));

    incoming.forEach((message) => messagesById.set(message.id, message));

    return [...messagesById.values()].sort((first, second) => first.id - second.id);
}

function getErrorMessage(error: unknown, fallback: string): string {
    if (axios.isAxiosError(error)) {
        const response = error.response?.data as {
            message?: string;
            errors?: Record<string, string[]>;
        } | undefined;

        return response?.errors
            ? Object.values(response.errors).flat()[0] ?? fallback
            : response?.message ?? fallback;
    }

    return fallback;
}

function isAdminMessage(message: ChatMessageBroadcast): boolean {
    const role = message.user.role.toLocaleLowerCase();

    return role === 'admin' || role === 'administrator' || role.includes('админ');
}

export default function SupportChatWidget() {
    const {user, isAuthenticated, isLoading: isAuthLoading} = useAuth();
    const translations = useMemo(
        () => BootstrapService.getModules()['supportchat'] as unknown as SupportChatTranslations,
        [],
    );

    const [isOpen, setIsOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [isLoaded, setIsLoaded] = useState(false);
    const [isSending, setIsSending] = useState(false);
    const [isResolving, setIsResolving] = useState(false);
    const [room, setRoom] = useState<ChatRoom | null>(null);
    const [messages, setMessages] = useState<ChatMessageBroadcast[]>([]);
    const [draft, setDraft] = useState('');
    const [loadError, setLoadError] = useState<string | null>(null);
    const [sendError, setSendError] = useState<string | null>(null);
    const [roomActionError, setRoomActionError] = useState<string | null>(null);
    const [connectionError, setConnectionError] = useState<string | null>(null);
    const bottomRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLTextAreaElement>(null);

    const loadChat = useCallback(async () => {
        if (isLoading || isLoaded) {
            return;
        }

        setIsLoading(true);
        setLoadError(null);

        try {
            const currentRoom = await getCurrentRoom();
            setRoom(currentRoom);
            setConnectionError(null);

            const history = await getRoomMessages(currentRoom.id);
            setMessages((existing) => mergeMessages(existing, history));
            setIsLoaded(true);
        } catch (error) {
            setLoadError(getErrorMessage(error, translations.load_error));
        } finally {
            setIsLoading(false);
        }
    }, [isLoaded, isLoading, translations.load_error]);

    const handleRealtimeMessage = useCallback((message: ChatMessageBroadcast) => {
        setMessages((existing) => mergeMessages(existing, [message]));
    }, []);

    const handleRealtimeError = useCallback(() => {
        setConnectionError(translations.connection_error);
    }, [translations.connection_error]);

    useChatRoomSubscription(room?.id ?? null, handleRealtimeMessage, handleRealtimeError);

    const hasUserMessage = messages.some((message) => !isAdminMessage(message));

    useEffect(() => {
        if (isOpen) {
            bottomRef.current?.scrollIntoView({behavior: 'smooth', block: 'end'});
            inputRef.current?.focus();
        }
    }, [isOpen, isLoading, messages]);

    useEffect(() => {
        setIsOpen(false);
        setIsLoaded(false);
        setRoom(null);
        setMessages([]);
        setLoadError(null);
        setSendError(null);
        setRoomActionError(null);
    }, [user?.id]);

    const toggleChat = () => {
        const nextIsOpen = !isOpen;
        setIsOpen(nextIsOpen);

        if (nextIsOpen) {
            void loadChat();
        }
    };

    const sendMessage = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const messageText = draft.trim();

        if (!room || room.status !== 'open' || !messageText || isSending || isResolving) {
            return;
        }

        setIsSending(true);
        setSendError(null);

        try {
            const message = await sendRoomMessage(room.id, messageText);
            setMessages((existing) => mergeMessages(existing, [message]));
            setDraft('');
        } catch (error) {
            setSendError(getErrorMessage(error, translations.send_error));
        } finally {
            setIsSending(false);
        }
    };

    const markRoomResolved = async () => {
        if (!room || room.status !== 'open' || isResolving || isSending) {
            return;
        }

        setIsResolving(true);
        setRoomActionError(null);

        try {
            const resolvedRoom = await resolveRoom(room.id);
            setRoom(resolvedRoom);
            setDraft('');
        } catch (error) {
            setRoomActionError(getErrorMessage(error, translations.resolve_error));
        } finally {
            setIsResolving(false);
        }
    };

    const startNewConversation = async () => {
        if (isLoading) {
            return;
        }

        setIsLoading(true);
        setIsLoaded(false);
        setLoadError(null);
        setRoomActionError(null);
        setRoom(null);
        setMessages([]);
        setDraft('');

        try {
            const nextRoom = await getCurrentRoom();
            setRoom(nextRoom);
            setConnectionError(null);

            const history = await getRoomMessages(nextRoom.id);
            setMessages(history);
            setIsLoaded(true);
        } catch (error) {
            setLoadError(getErrorMessage(error, translations.load_error));
        } finally {
            setIsLoading(false);
        }
    };

    const handleInputKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
        if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            event.currentTarget.form?.requestSubmit();
        }
    };

    if (isAuthLoading || !isAuthenticated || !user || user.role?.toLowerCase() === 'admin') {
        return null;
    }

    return (
        <div className="support-chat-widget">
            {isOpen && (
                <section
                    className="support-chat-widget__panel"
                    aria-label={translations.s_chat}
                    aria-busy={isLoading}
                    role="dialog"
                >
                    <header className="support-chat-widget__header">
                        <div className="support-chat-widget__avatar" aria-hidden="true">
                            <Headphones size={21}/>
                        </div>
                        <div className="support-chat-widget__heading">
                            <h2>{translations.s_chat}</h2>
                            <p><span className="support-chat-widget__status-dot"/>{translations.subtitle}</p>
                        </div>
                        <button
                            className="support-chat-widget__close"
                            type="button"
                            aria-label={translations.close_chat}
                            onClick={() => setIsOpen(false)}
                        >
                            <X size={20}/>
                        </button>
                    </header>

                    <div className="support-chat-widget__messages" aria-live="polite" aria-relevant="additions text">
                        {isLoading && !isLoaded && (
                            <div className="support-chat-widget__loading" role="status">
                                <LoaderCircle size={20} className="support-chat-widget__spinner"/>
                                <span>{translations.loading}</span>
                            </div>
                        )}

                        {loadError && (
                            <div className="support-chat-widget__error" role="alert">
                                <p>{loadError}</p>
                                <button type="button" onClick={() => void loadChat()}>{translations.retry}</button>
                            </div>
                        )}

                        {isLoaded && messages.length === 0 && (
                            <div className="support-chat-widget__welcome">
                                <span className="support-chat-widget__welcome-icon" aria-hidden="true">
                                    <Headphones size={19}/>
                                </span>
                                <strong>{translations.welcome_title}</strong>
                                <p>{translations.welcome_body}</p>
                            </div>
                        )}

                        {messages.map((message) => {
                            const isSupport = isAdminMessage(message);

                            return (
                                <article
                                    className={`support-chat-message ${isSupport ? 'support-chat-message--support' : 'support-chat-message--mine'}`}
                                    key={message.id}
                                >
                                    {isSupport && <span className="support-chat-message__sender">{message.user.name}</span>}
                                    <p className="support-chat-message__text">{message.message}</p>
                                    <time className="support-chat-message__time">{message.created_at}</time>
                                </article>
                            );
                        })}

                        <div ref={bottomRef}/>
                    </div>

                    {connectionError && (
                        <p className="support-chat-widget__connection-error" role="status">{connectionError}</p>
                    )}

                    {roomActionError && <p className="support-chat-widget__send-error" role="alert">{roomActionError}</p>}

                    {room?.status === 'resolved' ? (
                        <div className="support-chat-widget__resolved" role="status">
                            <p><CheckCircle2 size={17}/>{translations.resolved_notice}</p>
                            <button type="button" onClick={() => void startNewConversation()} disabled={isLoading}>
                                {isLoading
                                    ? <LoaderCircle size={16} className="support-chat-widget__spinner"/>
                                    : <RotateCcw size={16}/>
                                }
                                {translations.new_conversation}
                            </button>
                        </div>
                    ) : (
                        <>
                            {room?.status === 'open' && hasUserMessage && (
                                <div className="support-chat-widget__room-actions">
                                    <button type="button" onClick={() => void markRoomResolved()} disabled={isResolving || isSending}>
                                        {isResolving
                                            ? <LoaderCircle size={15} className="support-chat-widget__spinner"/>
                                            : <CheckCircle2 size={15}/>
                                        }
                                        {isResolving ? translations.resolving : translations.mark_resolved}
                                    </button>
                                </div>
                            )}

                            {sendError && <p className="support-chat-widget__send-error" role="alert">{sendError}</p>}

                            <form className="support-chat-widget__composer" onSubmit={sendMessage}>
                                <label className="support-chat-widget__sr-only" htmlFor="support-chat-message-input">
                                    {translations.input_label}
                                </label>
                                <textarea
                                    id="support-chat-message-input"
                                    ref={inputRef}
                                    value={draft}
                                    onChange={(event) => setDraft(event.target.value)}
                                    onKeyDown={handleInputKeyDown}
                                    placeholder={translations.placeholder}
                                    maxLength={2000}
                                    rows={1}
                                    disabled={!isLoaded || isSending || isResolving || room?.status !== 'open'}
                                />
                                <button
                                    className="support-chat-widget__send"
                                    type="submit"
                                    aria-label={translations.send}
                                    disabled={!isLoaded || room?.status !== 'open' || !draft.trim() || isSending || isResolving}
                                >
                                    {isSending
                                        ? <LoaderCircle size={18} className="support-chat-widget__spinner"/>
                                        : <Send size={18}/>
                                    }
                                </button>
                            </form>
                            <p className="support-chat-widget__footnote">{translations.message_limit}</p>
                        </>
                    )}
                </section>
            )}

            <button
                className={`support-chat-widget__launcher ${isOpen ? 'support-chat-widget__launcher--open' : ''}`}
                type="button"
                aria-label={isOpen ? translations.close_chat : translations.open_chat}
                aria-expanded={isOpen}
                onClick={toggleChat}
            >
                {isOpen ? <X size={23}/> : <MessageCircle size={24}/>}
            </button>
        </div>
    );
}
