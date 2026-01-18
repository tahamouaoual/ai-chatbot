
export type Role = 'user' | 'model';

export interface Message {
  role: Role;
  text: string;
  image?: string;
  timestamp: Date;
}

export interface ChatState {
  messages: Message[];
  isLoading: boolean;
  isOpen: boolean;
}
