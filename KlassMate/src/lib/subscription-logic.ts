import type { Subscription } from './queries';
export function subscriptionPresentation(subscription: Subscription | null | undefined) {
 const status = subscription?.status === 'active' && subscription.active_until && Date.parse(subscription.active_until) <= Date.now() ? 'expired' : subscription?.status;
 return { active: status === 'active', label: status === 'active' ? 'Active' : status === 'pending' ? 'Pending' : status === 'cancelled' ? 'Cancelled' : status === 'expired' ? 'Expired' : 'Free access', plan: subscription?.plan_name?.trim() || 'Free access' };
}
