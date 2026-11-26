import axiosInstance from './axiosInstance'
import {
    ChatMessageItem,
    ConversationSummary,
    ConversationType,
    MessagesResponse,
    OpenConversationResult,
} from '../utils/ChatUtils'

const ChatServices = {
    getConversations: async (type?: ConversationType): Promise<ConversationSummary[]> => {
        const res = await axiosInstance.get('Chat/conversations', { params: type ? { type } : undefined })
        return res.data
    },

    getUnreadCount: async (): Promise<number> => {
        const res = await axiosInstance.get('Chat/unread-count')
        return res.data?.count ?? 0
    },

    // afterId: يجيب الرسائل الجديدة بس (للتحديث الدوري)
    getMessages: async (conversationId: number, afterId?: number): Promise<MessagesResponse> => {
        const res = await axiosInstance.get(`Chat/conversations/${conversationId}/messages`, {
            params: afterId ? { afterId } : undefined,
        })
        return res.data
    },

    sendMessage: async (conversationId: number, body: string): Promise<ChatMessageItem> => {
        const res = await axiosInstance.post(`Chat/conversations/${conversationId}/messages`, { body })
        return res.data
    },

    // المتدرب: يفتح/يبدأ شات مع الكابتن بتاعه
    getOrCreateWithCaptain: async (): Promise<OpenConversationResult> => {
        const res = await axiosInstance.post('Chat/conversations/with-captain')
        return res.data
    },

    // الكابتن: يفتح/يبدأ شات مع متدرب تابع له
    getOrCreateWithTrainee: async (traineeId: number): Promise<OpenConversationResult> => {
        const res = await axiosInstance.post(`Chat/conversations/with-trainee/${traineeId}`)
        return res.data
    },

    // ولي الأمر: يفتح/يبدأ شات مع الإدارة
    getOrCreateWithGym: async (): Promise<OpenConversationResult> => {
        const res = await axiosInstance.post('Chat/conversations/with-gym')
        return res.data
    },
}

export default ChatServices
