import Link from "next/link";
import Heading from "../ui/Heading";
import { ChevronDoubleRightIcon } from '@heroicons/react/24/outline';
import { getDataForCropPage } from "../lib/actions";
import SortCard from "../ui/sortCards/SortCard";
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Crops Page',
	description: 'Explore a variety of crops you can buy at Green Pato website'
};

const cropGuidePaths: Record<string, string> = {
	чеснок: "/crop-guides/garlic",
	лук: "/crop-guides/onion",
	шалот: "/crop-guides/shalot",
};

export default async function CropsPage() {
	const sections = (await getDataForCropPage()).sections;
	return (
		<div className="w-full flex justify-center">
			<div className="w-full max-w-7xl min-w-xs flex flex-column justify-center">
				<div className="max-w-6xl mx-auto px-4 py-8 lg:py-12">
					<Heading level={2} className="text-3xl md:text-4xl font-bold text-center pb-4 lg:pb-8">Культуры</Heading>
					{sections.map((section, index) => {
						return(
							<div key={`${section.title}-${index}`} className="pb-8 lg:pb-12">
								<div className="flex justify-between flex-col sm:flex-row sm:items-center sm:gap-2">
									<Heading level={5} className="font-semibold pb-2 sm:pb-4">{section.title}</Heading>
									<Link href={cropGuidePaths[section.title] ?? "/"} className="inline-flex items-center gap-2 text-foreground lowercase text-sm font-extrabold pb-3 sm:pb-0">
										<span className="underline underline-offset-3">Подробнее о культуре</span>
										<ChevronDoubleRightIcon className="h-5 w-5" />
									</Link>
									</div>
								<ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
									{section.items.map((item, index) => (
										<SortCard key={`${item.title}-${index}`} item={item} />
									))}
								</ul>
							</div>
						)
					})}
				</div>
			</div>
		</div>
	)
}