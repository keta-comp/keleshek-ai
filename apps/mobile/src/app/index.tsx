import { Redirect } from 'expo-router';
import { readOnboarded } from '~/lib/onboarding';
import { useSession } from '~/lib/session';
import { Loading } from '~/components/ui';

/** Yo'nish darvozasi: tanishtiruv → kirish → bosh sahifa. */
export default function Gate() {
  const status = useSession(state => state.status);
  if (!readOnboarded()) return <Redirect href="/onboarding" />;
  if (status === 'loading') return <Loading />;
  if (status === 'anon') return <Redirect href="/kirish" />;
  return <Redirect href="/home" />;
}
