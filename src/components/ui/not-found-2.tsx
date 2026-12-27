import { Button } from "@/components/ui/button";
import {
	Empty,
	EmptyContent,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@/components/ui/empty";
import { HomeIcon } from "lucide-react";
import { BackgroundParticles } from "@/components/common/BackgroundParticles";

export function NotFound() {
	return (
		<div className="relative flex min-h-screen w-full items-center justify-center p-4 sm:p-6 bg-[#FBF8F3] dark:bg-[#09090D] text-stone-900 dark:text-stone-100 overflow-hidden">
			<BackgroundParticles />

			<Empty className="relative z-10 max-w-md w-full">
				<EmptyHeader className="space-y-4">
					<EmptyTitle className="font-display font-black text-7xl sm:text-8xl md:text-9xl tracking-tighter text-transparent bg-clip-text bg-gradient-to-b from-red-700 via-orange-600 to-amber-500 dark:from-amber-200 dark:via-orange-400 dark:to-red-600 select-none">
						404
					</EmptyTitle>
					<EmptyDescription className="text-sm sm:text-base text-stone-500 dark:text-stone-400 text-center text-balance max-w-xs mx-auto leading-relaxed">
						Trang bạn đang tìm kiếm có thể đã được di chuyển hoặc không tồn tại trên hệ thống
					</EmptyDescription>
				</EmptyHeader>
				<EmptyContent className="pt-2">
					<div className="flex items-center justify-center">
						<Button asChild size="lg">
							<a href="/">
								<HomeIcon className="size-4 mr-2" data-icon="inline-start" />
								Về trang chủ
							</a>
						</Button>
					</div>
				</EmptyContent>
			</Empty>
		</div>
	);
}
export default NotFound;
