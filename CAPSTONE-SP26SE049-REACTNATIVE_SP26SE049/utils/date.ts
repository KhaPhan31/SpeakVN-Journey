export const formatLastActive = (isoString: string | undefined) => {
  if (!isoString) return 'Chưa hoạt động';
  const d = new Date(isoString);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return 'Vừa hoạt động';
  if (diffMins < 60) return `Hoạt động ${diffMins} phút trước`;
  if (diffHours < 24) return `Hoạt động ${diffHours} giờ trước`;
  return `Hoạt động ${diffDays} ngày trước`;
};
