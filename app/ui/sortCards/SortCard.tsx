import Image from "next/image";
import Link from "next/link";
import Button from "@/app/ui/Button";
import type { CropCard } from "@/app/lib/definitions";

export default function SortCard({ item }: { item: CropCard }) {
	return (
		<li className="h-auto flex flex-col gap-2 sm:gap-4 justify-between bg-(--light-main)/50 rounded-lg border border-foreground/30 overflow-hidden">
			<Link href={`/catalog/${item.id}`} className="block">
				<div className="relative w-full" style={{ paddingBottom: "50%" }}>
					<Image
						src={item.imageSrc}
						width={360}
						height={180}
						alt={item.title}
						className="absolute inset-0 w-full h-full object-cover"
					/>
				</div>

				<div className="p-4">
					<span className="text-(--secondary) sm:text-lg font-extrabold uppercase">
						{item.title}
					</span>
				</div>

				<div className="text-foreground text-sm font-light flex flex-col gap-4 px-4">
					<div>
						<span className="font-semibold">Особенности сорта: </span>
						<span>{item.cropChars}</span>
					</div>
					<div>
						<span className="font-semibold">Описание головки: </span>
						<span>{item.cropDescr}</span>
					</div>
				</div>
			</Link>

			<Link href={`/catalog/${item.id}`} className="p-4">
				<Button
					height={52}
					color="#064929"
					backgroundColor="#D3D34F"
					borderColor="#064929"
					className="w-full font-bold text-xl uppercase transition-all duration-200 hover:opacity-90 hover:shadow-md active:opacity-100"
				>
					Купить
				</Button>
			</Link>
		</li>
	);
}
