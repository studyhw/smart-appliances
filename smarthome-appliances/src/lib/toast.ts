type ToastType = 'success' | 'error' | 'info';

const CONTAINER_ID = 'app-toast-container';

const getContainer = (): HTMLDivElement => {
  let container = document.getElementById(CONTAINER_ID) as HTMLDivElement | null;
  if (!container) {
    container = document.createElement('div');
    container.id = CONTAINER_ID;
    container.style.position = 'fixed';
    container.style.top = '50%';
    container.style.left = '50%';
    container.style.transform = 'translate(-50%, -50%)';
    container.style.zIndex = '10000';
    container.style.display = 'flex';
    container.style.flexDirection = 'column';
    container.style.alignItems = 'center';
    container.style.gap = '12px';
    container.style.width = 'min(92vw, 520px)';
    container.style.pointerEvents = 'none';
    document.body.appendChild(container);
  }
  return container;
};

const getTypeStyles = (type: ToastType) => {
  switch (type) {
    case 'success':
      return { bg: '#ecfdf5', border: '#a7f3d0', color: '#065f46' };
    case 'error':
      return { bg: '#fef2f2', border: '#fecaca', color: '#991b1b' };
    default:
      return { bg: '#eff6ff', border: '#bfdbfe', color: '#1e3a8a' };
  }
};

export const showToast = (message: string, type: ToastType = 'info', duration = 2600) => {
  const container = getContainer();
  const styles = getTypeStyles(type);
  const toast = document.createElement('div');

  toast.style.pointerEvents = 'auto';
  toast.style.width = '100%';
  toast.style.textAlign = 'center';
  toast.style.background = styles.bg;
  toast.style.border = `1px solid ${styles.border}`;
  toast.style.color = styles.color;
  toast.style.borderRadius = '14px';
  toast.style.padding = '16px 18px';
  toast.style.fontSize = '15px';
  toast.style.fontWeight = '700';
  toast.style.boxShadow = '0 18px 40px rgba(0, 0, 0, 0.18)';
  toast.style.opacity = '0';
  toast.style.transform = 'translateY(8px) scale(0.98)';
  toast.style.transition = 'all 180ms ease';
  toast.style.cursor = 'pointer';
  toast.textContent = message;
  toast.title = '点击关闭';

  const remove = () => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(8px) scale(0.98)';
    setTimeout(() => toast.remove(), 180);
  };

  toast.addEventListener('click', remove);
  container.appendChild(toast);

  requestAnimationFrame(() => {
    toast.style.opacity = '1';
    toast.style.transform = 'translateY(0) scale(1)';
  });

  window.setTimeout(remove, duration);
};
