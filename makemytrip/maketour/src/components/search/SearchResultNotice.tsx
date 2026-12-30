import React from 'react';
import { ProviderConnection, TravelSearchStatus } from '../../types';

interface SearchResultNoticeProps {
  status: TravelSearchStatus;
  message?: string;
  provider?: ProviderConnection | null;
}

export const SearchResultNotice: React.FC<SearchResultNoticeProps> = ({ status, message, provider }) => {
  if (status === 'RESULTS') {
    if (provider?.provider !== 'LOCAL_DEMO') return null;
    return (
      <p className="muted" role="status" style={{ padding: '12px 16px', borderRadius: '12px', background: 'var(--accent-soft)', border: '1px solid var(--line)' }}>
        SAMPLE / DEMO inventory · {provider.message}
      </p>
    );
  }

  const providerHint = provider && !provider.configured ? ` ${provider.message}` : '';
  const copy =
    status === 'SERVICE_UNAVAILABLE'
      ? 'Search service is unavailable. Check the backend connection and try again.'
      : status === 'RATE_LIMITED'
      ? message || 'Too many requests. Please wait a moment before searching again.'
      : status === 'DATABASE_UNAVAILABLE'
      ? message || 'The travel database is temporarily unavailable. Please try again shortly.'
      : status === 'INVALID_ROUTE' || status === 'INVALID_TRAVEL_DATE'
      ? message
      : status === 'PROVIDER_NOT_CONFIGURED'
      ? `${message || 'A live provider is not configured.'}${providerHint}`
      : status === 'PROVIDER_UNAVAILABLE'
      ? message || 'The configured provider is temporarily unavailable.'
      : `${message || 'No listings match these filters.'}${providerHint}`;

  return <p className="muted" role="status">{copy}</p>;
};
