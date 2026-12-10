import styles from './OrderCrate.module.css';

type CrateState =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'packed'
  | 'delivery'
  | 'delivered'
  | 'completed'
  | 'cancelled';

type OrderCrateProps = {
  status?: string | null;
  orderNumber?: string | null;
  itemCount?: number;
};

const stateByStatus: Record<string, CrateState> = {
  pending: 'pending',
  confirmed: 'confirmed',
  processing: 'processing',
  packed: 'packed',
  shipped: 'packed',
  out_for_delivery: 'delivery',
  delivered: 'delivered',
  completed: 'completed',
  cancelled: 'cancelled',
  refunded: 'cancelled',
};

export default function OrderCrate({ status, orderNumber, itemCount }: OrderCrateProps) {
  if (!status || status === 'cancelled' || status === 'refunded') return null;

  const state = stateByStatus[status];
  if (!state) return null;

  return (
    <div className={styles.stage} data-state={state} aria-hidden="true">
      <div className={styles.crate}>
        <div className={`${styles.face} ${styles.front}`}>
          <div className={styles.label}>
            {orderNumber && <span className={styles.orderNumber}>{orderNumber}</span>}
            {itemCount !== undefined && (
              <span className={styles.itemCount}>
                {itemCount} {itemCount === 1 ? 'item' : 'items'}
              </span>
            )}
          </div>
          <span className={styles.stamp} data-visible={status === 'completed'}>
            Cash received
          </span>
        </div>
        <div className={`${styles.face} ${styles.back}`} />
        <div className={`${styles.face} ${styles.left}`} />
        <div className={`${styles.face} ${styles.right}`} />
        <div className={`${styles.face} ${styles.bottom}`} />
        <div className={`${styles.face} ${styles.lid}`} />
      </div>
    </div>
  );
}
