import { useTranslation } from 'react-i18next';
import { usePlaceImage } from '../hooks/usePlaceImage';
import type { Location } from '../stores/favorites';

export function PhotoCredit({ location }: { location: Location }) {
  const { t } = useTranslation();
  const { data } = usePlaceImage(location);
  if (!data) return null;
  return (
    <a
      href={data.sourceUrl}
      target="_blank"
      rel="noreferrer"
      className="block mt-1 truncate underline underline-offset-2"
    >
      {t('app.photo')}: {[data.author, data.license, 'Wikimedia'].filter(Boolean).join(' · ')}
    </a>
  );
}
