import { demoAssets } from '@/lib/prototype-data';
import AssetDetails from './AssetDetails';

export const dynamicParams = false;
export function generateStaticParams() {
  return demoAssets.map((asset) => ({ id: asset.id }));
}

export default function AssetDetailsPage() {
  return <AssetDetails />;
}
