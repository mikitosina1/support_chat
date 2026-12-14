import type {ReactModule} from '@/types/Module';

import {Headphones, Inbox} from 'lucide-react';

import SupportChatAdminPage from './pages/Admin/SupportChatAdminPage';
import SupportChatWidget from './widgets/SupportChatWidget';

const routes = [
    {
        path: 'support-chat/admin',
        element: <SupportChatAdminPage/>,
        handle: {title: 'supportchat.admin_title'},
    },
];

const navigation = [
    {
        id: 'support-chat-admin',
        title: 'supportchat.admin_title',
        route: '/support-chat/admin',
        section: 'modules',
        order: 110,
        icon: 'supportchat:inbox',
        roles: ['admin'],
    },
];

const moduleDefinition: ReactModule = {
    id: 'supportchat',
    name: 'SupportChat',
    widgets: [
        {
            id: 'user-support-chat',
            component: SupportChatWidget,
        },
    ],
    routes,
    navigation,
    icons: {inbox: Inbox, headphones: Headphones},
};

export default moduleDefinition;
