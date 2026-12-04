import { useState } from 'react';
import _ from 'lodash';
import { useMutation, useQuery } from '@tanstack/react-query';

import { useNotification } from 'src/components/common/NotificationProvider';
import { Button, buttonVariants } from 'src/components/shadui/button';
import { Card, CardContent, CardHeader, CardTitle } from 'src/components/shadui/card';
import { ADMIN_QUERY_KEY, getSupportRequests, markSupportRequestAnswered } from 'src/services/admin';
import type { AdminSupportRequest } from 'src/types/admin';

// Intentions: what people sent through Contact us (/contact). We reply from our own mailbox (the email each one sent
// to our inboxes already replies to them), then tick it off here so the other admins know it's been dealt with. Anyone
// can type any email into that form, so never treat the address as proof of whose account it is. An operator's page,
// so it's English only (no i18n).
// References: biveit-backend src/controllers/admin.py, services/support_requests.py

const _TABS: { isAnswered: boolean; label: string }[] = [
  { isAnswered: false, label: 'Open' },
  { isAnswered: true, label: 'Answered' },
];

// [Pure] A reply in the admin's own mail app, under the same subject as the email our inboxes got (biveit-backend
// services/support_requests.to_reply_subject), so it lands in the same thread on both sides. encodeURIComponent, not
// URLSearchParams: mail apps don't read its "+" as a space.
function buildReplyUrl(request: AdminSupportRequest) {
  return `mailto:${request.email}?subject=${encodeURIComponent(`Re: Your biveit message #${request.id}`)}`;
}

export default function AdminSupport() {
  const notify = useNotification();
  const [isAnswered, setIsAnswered] = useState(false);
  const { data: requests, isFetching, isError, refetch } = useQuery({
    queryKey: [ADMIN_QUERY_KEY, 'support-requests', isAnswered],
    queryFn: () => getSupportRequests(isAnswered),
    staleTime: 0,
  });

  const { mutate: markAnswered, isPending: isMarking } = useMutation({
    mutationFn: (request: AdminSupportRequest) => markSupportRequestAnswered(request.id),
    onSuccess: () => {
      notify('success', 'Marked as answered');
      refetch();
    },
    onError: error => {
      notify('error', _.get(error, 'code') === 409 ? 'Another admin already answered this one.' : 'Couldn\'t save that. Try again.');
      refetch();
    },
  });

  return (
    <div className='flex flex-col gap-6' data-page='admin-support'>
      <div className='flex items-center justify-between gap-4'>
        <h1 className='text-2xl font-semibold'>Contact us</h1>
        <Button variant='outline' size='sm' onClick={() => refetch()} disabled={isFetching} data-action='refresh'>
          {isFetching ? 'Refreshing…' : 'Refresh'}
        </Button>
      </div>

      <div className='flex flex-wrap gap-2'>
        {_.map(_TABS, tab => (
          <Button key={tab.label} size='sm' variant={tab.isAnswered === isAnswered ? 'default' : 'outline'} onClick={() => setIsAnswered(tab.isAnswered)} data-tab={tab.label}>
            {tab.label}
          </Button>
        ))}
      </div>

      {isError && <p className='text-sm text-destructive'>Couldn’t read the messages.</p>}

      <Card size='sm' data-section='support-requests'>
        <CardHeader>
          <CardTitle>{isAnswered ? 'Answered' : 'Open'} ({_.size(requests)})</CardTitle>
        </CardHeader>
        <CardContent className='flex flex-col'>
          {requests && _.isEmpty(requests) && <p className='py-2 text-sm text-muted-foreground'>Nothing here.</p>}
          {_.map(requests, request => (
            <div key={request.id} className='flex flex-col gap-3 border-b py-4 text-sm first:pt-1 last:border-0 sm:flex-row sm:items-start sm:justify-between' data-supportrequestid={request.id}>
              <div className='flex min-w-0 flex-col gap-1'>
                <span className='font-medium break-all'>{request.email}</span>
                <p className='text-xs text-muted-foreground'>
                  #{request.id} · {new Date(request.created_at).toLocaleString()}
                  {request.user_id && ` · signed in as user ${request.user_id}`}
                  {request.answered_at && ` · answered ${new Date(request.answered_at).toLocaleString()}`}
                  {request.answered_by_username && ` by ${request.answered_by_username}`}
                </p>
                <p className='mt-1 leading-relaxed break-words whitespace-pre-wrap'>{request.message}</p>
              </div>
              <div className='flex shrink-0 gap-2'>
                <a href={buildReplyUrl(request)} className={buttonVariants({ size: 'sm', variant: 'outline' })} data-action='reply'>
                  Reply
                </a>
                {!isAnswered && (
                  <Button size='sm' disabled={isMarking} onClick={() => markAnswered(request)} data-action='mark-answered'>
                    Mark as answered
                  </Button>
                )}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
