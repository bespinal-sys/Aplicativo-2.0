import {
  Building,
  Building2,
  Warehouse,
} from 'lucide-react';
import { UnitIconKey } from '../types';

interface UnitIconProps {
  iconKey: UnitIconKey;
  className?: string;
}

export function UnitIcon({ iconKey, className = 'w-5 h-5' }: UnitIconProps) {
  switch (iconKey) {
    case 'tower1':
    case 'tower2':
      return <Building2 className={className} />;
    case 'buildingA':
    case 'buildingB':
    case 'buildingC':
      return <Building className={className} />;
    case 'basement':
      return <Warehouse className={className} />;
    default:
      return <Building2 className={className} />;
  }
}
