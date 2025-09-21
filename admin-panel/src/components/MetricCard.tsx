import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MetricCardProps {
  title: string;
  value: string | number;
  change?: string;
  changeType?: 'positive' | 'negative' | 'neutral';
  icon: LucideIcon;
  variant?: 'default' | 'emergency' | 'success' | 'warning';
  onClick?: () => void;
}

const MetricCard = ({ 
  title, 
  value, 
  change, 
  changeType = 'neutral', 
  icon: Icon,
  variant = 'default',
  onClick
}: MetricCardProps) => {
  const getVariantStyles = () => {
    switch (variant) {
      case 'emergency':
        return {
          card: 'border-emergency/20 bg-emergency-bg',
          icon: 'bg-emergency text-emergency-foreground',
          value: 'text-emergency'
        };
      case 'success':
        return {
          card: 'border-success/20 bg-success/5',
          icon: 'bg-success text-success-foreground',
          value: 'text-success'
        };
      case 'warning':
        return {
          card: 'border-warning/20 bg-warning/5',
          icon: 'bg-warning text-warning-foreground',
          value: 'text-warning'
        };
      default:
        return {
          card: 'border-metric-border bg-metric-bg hover:shadow-sm',
          icon: 'bg-primary text-primary-foreground',
          value: 'text-foreground'
        };
    }
  };

  const getChangeStyles = () => {
    switch (changeType) {
      case 'positive':
        return 'text-success bg-success/10';
      case 'negative':
        return 'text-emergency bg-emergency/10';
      default:
        return 'text-muted-foreground bg-muted';
    }
  };

  const styles = getVariantStyles();

  return (
    <Card className={cn(
      "transition-all duration-200 hover:shadow-md",
      onClick ? "cursor-pointer hover:scale-[1.02]" : "",
      styles.card
    )}
    onClick={onClick}>
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className="space-y-2">
            <p className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
              {title}
            </p>
            <div className="flex items-baseline space-x-2">
              <p className={cn("text-3xl font-bold", styles.value)}>
                {value}
              </p>
              {change && (
                <Badge 
                  variant="secondary"
                  className={cn("text-xs", getChangeStyles())}
                >
                  {change}
                </Badge>
              )}
            </div>
          </div>
          
          <div className={cn(
            "p-3 rounded-lg",
            styles.icon
          )}>
            <Icon className="w-6 h-6" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default MetricCard;