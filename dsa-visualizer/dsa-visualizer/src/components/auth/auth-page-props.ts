import 'server-only';
import { redirect } from 'next/navigation';
import { authOptions } from '@/lib/server/auth';
import { getCurrentUser } from '@/lib/server/api';
import { safeCallbackUrl } from '@/lib/utils';

/** Shared by sign-in and sign-up. Sends people who are already signed in straight on. */
export async function getAuthPageProps(params: Record<string, string | string[] | undefined>) {
  const callbackUrl = safeCallbackUrl(params.callbackUrl);
  if (await getCurrentUser()) redirect(callbackUrl);
  // The same list getProviders() returns, without a round trip from the browser.
  const providers = authOptions.providers.filter((p) => p.type === 'oauth').map(({ id, name }) => ({ id, name }));
  return { callbackUrl, providers };
}
