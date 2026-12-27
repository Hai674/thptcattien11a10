import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

interface SeoMeta {
  title: string;
  description: string;
  robots?: string;
}

const SITE_ORIGIN =
  typeof window !== 'undefined' && window.location?.origin
    ? window.location.origin
    : 'https://thptcattien11a10.vercel.app';

const ROUTE_META: Record<string, SeoMeta> = {
  '/': {
    title: 'Tập Thể Lớp 11A10 | THPT Cát Tiên — Gắn Kết & Vươn Xa',
    description:
      'Cổng thông tin độc quyền của Tập thể Lớp 11A10 Trường THPT Cát Tiên: thời khóa biểu trực tiếp, bản tin lớp, danh sách thành viên, kỷ yếu và đấu trường 10 mini game gọi tên.',
  },
  '/thoi-khoa-bieu': {
    title: 'Thời Khóa Biểu 11A10 | THPT Cát Tiên',
    description:
      'Theo dõi lịch học buổi Sáng và buổi Chiều chính thức của lớp 11A10 Trường THPT Cát Tiên, hỗ trợ nhập Excel và in ấn.',
  },
  '/thong-bao': {
    title: 'Bảng Tin & Thông Báo 11A10 | THPT Cát Tiên',
    description:
      'Cập nhật thông báo khẩn, lịch học tập, nề nếp và hoạt động phong trào của tập thể lớp 11A10 THPT Cát Tiên.',
  },
  '/thanh-vien': {
    title: 'Danh Sách Thành Viên 11A10 | THPT Cát Tiên',
    description:
      'Hồ sơ ban cán sự và danh sách toàn thể học sinh lớp 11A10 Trường THPT Cát Tiên niên khóa 2026–2027.',
  },
  '/thu-vien': {
    title: 'Kỷ Yếu & Kho Tài Liệu 11A10 | THPT Cát Tiên',
    description:
      'Lưu giữ khoảnh khắc ảnh kỷ yếu tuổi học trò và tài liệu học tập chia sẻ nội bộ của lớp 11A10 THPT Cát Tiên.',
  },
  '/vong-quay': {
    title: 'Đấu Trường 10 Mini Game Gọi Tên | Lớp 11A10',
    description:
      '10 chế độ gọi tên kiểm tra bài cũ cực cháy cho lớp 11A10: Vòng quay, Đua vịt, Máy xèng, Lật bài, UFO, Plinko, Bom hẹn giờ, Thiên thạch, 1v1 và Xí ngầu.',
  },
  '/login': {
    title: 'Đăng Nhập | Lớp 11A10 THPT Cát Tiên',
    description: 'Đăng nhập cổng thông tin nội bộ lớp 11A10 Trường THPT Cát Tiên.',
    robots: 'noindex, nofollow',
  },
  '/register': {
    title: 'Đăng Ký Thành Viên | Lớp 11A10 THPT Cát Tiên',
    description: 'Đăng ký tài khoản thành viên lớp 11A10 Trường THPT Cát Tiên.',
    robots: 'noindex, nofollow',
  },
  '/ca-nhan': {
    title: 'Hồ Sơ Cá Nhân | Lớp 11A10 THPT Cát Tiên',
    description: 'Trang cá nhân và tùy chỉnh ảnh đại diện học sinh lớp 11A10.',
    robots: 'noindex, nofollow',
  },
};

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function usePageSeo() {
  const { pathname } = useLocation();

  useEffect(() => {
    const isAdmin = pathname.startsWith('/admin');
    const isAnnouncementDetail = pathname.startsWith('/thong-bao/') && pathname.length > '/thong-bao/'.length;

    const meta: SeoMeta = isAdmin
      ? {
          title: 'Quản Trị 11A10 | Ban Cán Sự THPT Cát Tiên',
          description: 'Bảng điều khiển quản trị nội bộ lớp 11A10 THPT Cát Tiên.',
          robots: 'noindex, nofollow',
        }
      : isAnnouncementDetail
      ? {
          title: 'Chi Tiết Thông Báo | Lớp 11A10 THPT Cát Tiên',
          description: 'Thông báo chính thức từ Ban Cán Sự và GVCN lớp 11A10 Trường THPT Cát Tiên.',
        }
      : ROUTE_META[pathname] || {
          title: 'Tập Thể Lớp 11A10 | THPT Cát Tiên',
          description: 'Cổng thông tin số chính thức của Tập thể Lớp 11A10 Trường THPT Cát Tiên.',
        };

    document.title = meta.title;
    upsertMeta('name', 'description', meta.description);
    upsertMeta('name', 'robots', meta.robots || 'index, follow');
    upsertMeta('property', 'og:title', meta.title);
    upsertMeta('property', 'og:description', meta.description);
    upsertMeta('property', 'og:url', `${SITE_ORIGIN}${pathname}`);
    upsertMeta('name', 'twitter:title', meta.title);
    upsertMeta('name', 'twitter:description', meta.description);

    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', `${SITE_ORIGIN}${pathname}`);
  }, [pathname]);
}
