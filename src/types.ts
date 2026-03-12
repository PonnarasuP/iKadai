import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export interface User {
  id: number;
  mobile: string;
  name: string;
  address: string;
  role: 'customer' | 'admin';
}

export interface Product {
  id: number;
  name: string;
  description: string;
  price: number;
  category: string;
  image_url: string;
  is_available: number;
}

export interface CartItem extends Product {
  quantity: number;
}

export interface Order {
  id: number;
  user_id: number;
  total_amount: number;
  status: 'pending' | 'delivered' | 'cancelled';
  payment_method: string;
  created_at: string;
  items_summary: string;
  user_name?: string;
  user_mobile?: string;
  user_address?: string;
}
