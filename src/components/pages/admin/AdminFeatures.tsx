import _ from 'lodash';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronRightIcon } from 'lucide-react';

import { useNotification } from 'src/components/common/NotificationProvider';
import { Card, CardAction, CardContent, CardHeader, CardTitle } from 'src/components/shadui/card';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from 'src/components/shadui/collapsible';
import { Switch } from 'src/components/shadui/switch';
import { ADMIN_QUERY_KEY, getFeatures, setFeature } from 'src/services/admin';
import { SYSTEM_CONFIG_QUERY_KEY } from 'src/services/systemConfig';

// Intentions: the feature flags, switched on and off for everyone, in effect at once (pages already open catch up
// within a minute or so, or on a reload). Which flags there are, what they say and how they're grouped is the backend's list, so a new one
// needs nothing here. An operator's page, so it's English only (no i18n).
// References: biveit-backend src/services/features.py, controllers/admin.py
export default function AdminFeatures() {
  const notify = useNotification();
  const queryClient = useQueryClient();
  const queryKey = [ADMIN_QUERY_KEY, 'features'];
  const { data, isError } = useQuery({ queryKey, queryFn: getFeatures, staleTime: 0 });
  const { mutate: switchFeature, isPending } = useMutation({
    mutationFn: ({ key, isEnabled }: { key: string; isEnabled: boolean }) => setFeature(key, isEnabled),
    onSuccess: updated => {
      queryClient.setQueryData(queryKey, updated);
      // This browser's own copy of the flags, so the admin sees the change right away.
      queryClient.invalidateQueries({ queryKey: [SYSTEM_CONFIG_QUERY_KEY] });
      notify('success', 'Saved');
    },
    onError: () => notify('error', 'Couldn’t save that. Try again.'),
  });
  const isShowingPrices = !!_.find(data?.features, { key: 'FEATURE_SHOW_PRICES' })?.enabled;

  return (
    <div className='flex flex-col gap-6' data-page='admin-features'>
      <div>
        <h1 className='text-2xl font-semibold'>Features</h1>
        <p className='mt-1 text-sm text-muted-foreground'>Switch parts of Biveit on and off for everyone.</p>
      </div>

      {isError && <p className='text-sm text-destructive'>Couldn’t read the features.</p>}

      {_.map(_.groupBy(data?.features, 'group'), (features, group) => (
        // Closed until clicked, so the page opens as a short list of groups.
        <Collapsible key={group} data-feature-group={group}>
          <h2 className='text-lg font-semibold'>
            <CollapsibleTrigger className='group flex cursor-pointer items-center gap-1.5 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring/40'>
              {group}
              <ChevronRightIcon aria-hidden='true' className='size-4 text-muted-foreground transition-transform group-data-[panel-open]:rotate-90' />
            </CollapsibleTrigger>
          </h2>
          <CollapsibleContent className='flex flex-col gap-3 pt-3'>
            {_.map(features, feature => (
              <Card key={feature.key} size='sm' data-feature={feature.key} data-enabled={feature.enabled}>
                <CardHeader>
                  <CardTitle>{feature.label}</CardTitle>
                  <CardAction>
                    <Switch
                      aria-label={feature.label}
                      checked={feature.enabled}
                      disabled={isPending}
                      onCheckedChange={isEnabled => switchFeature({ key: feature.key, isEnabled })}
                      data-action='toggle-feature'
                    />
                  </CardAction>
                </CardHeader>
                <CardContent className='flex flex-col gap-2 text-sm text-muted-foreground'>
                  <p>{feature.description}</p>
                  {feature.key === 'FEATURE_SHOW_PRICES' && !data?.purchases_open && (
                    <p data-note='purchases-closed'>
                      {isShowingPrices
                        ? 'Buying is still closed: checkout doesn’t charge these prices yet.'
                        : 'Buying is closed. Turning this on shows the prices, but buying stays closed until checkout charges them.'}
                    </p>
                  )}
                </CardContent>
              </Card>
            ))}
          </CollapsibleContent>
        </Collapsible>
      ))}
    </div>
  );
}
