import Image from "next/image";
import { Delivery, Payment } from "../../lib/definitions";
import Heading from "../../ui/Heading";

const deliveryCards: Delivery[] = [
	// {imageSrc: '/deliverySection/5post.jpg', imageDescription: '5post'},
	// {imageSrc: '/deliverySection/boxberry.jpg', imageDescription: 'boxberry'},
	{imageSrc: '/deliverySection/yadelivery.webp', imageDescription: 'yadelivery'},
	// {imageSrc: '/deliverySection/ozon-pay.webp', imageDescription: 'ozonpay'},
	// {imageSrc: '/deliverySection/ozon.jpg', imageDescription: 'ozon'},
	// {imageSrc: '/deliverySection/cdek.jpg', imageDescription: 'cdek'},
	// {imageSrc: '/deliverySection/pochta.jpg', imageDescription: 'pochta'}
];

const paymentCards: Payment[] = [
	{imageSrc: '/deliverySection/ozon-pay.webp', imageDescription: 'ozonpay'}
]

export default function DeliverySection() {
	return (
		<section id="delivery" className="w-full pb-8 md:pb-16 scroll-mt-40">
			<div className="max-w-7xl mx-auto grid justify-center">
				<Heading level={2} className="text-3xl md:text-4xl font-bold text-center pb-8 lg:pb-12">Доставка, оплата и возврат</Heading>
				{/* <!-- 3-Column Grid --> */}
				<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-6 px-4 md:px-8">
					{/* <!-- Column 1 --> */}
					{deliveryCards.map((card, index) => {
						return (
							<div  key={index} className="flex justify-center items-center">
								<Image
									src={card.imageSrc}
									width={380}
									height={190}
									alt={card.imageDescription}
									className="w-full max-w-70 xs:max-w-[320px] sm:max-w-87.5 md:max-w-100 h-auto rounded-lg border border-gray-200 object-contain"
								/>
						</div>
							)
					} )}
				</div>
				{/* text div  */}
				<div className="px-4 md:px-8 text-base md:text-lg font-light text-foreground pt-4 md:pt-8">
					<Heading level={6} className="py-4">Доставка</Heading>
					<p className="pb-2">Доставка заказов осуществляется через сервис доставки Яндекс Доставка. Яндекс Доставка - это быстрая и надежная доставка в более чем 14000 пунктов выдачи по всей России, включая Калининградскую область.</p>
					<p className="pb-2">На странице Оформления заказа заполните контактную форму. Указывайте свою актуальную электронную почту и номер мобильного телефона. На этот номер придет уведомление о готовности заказа к выдаче и код для получения. Выберите удобный вам ПВЗ Яндекс Доставки - система сразу покажет вам стоимость доставки вашего заказа и сроки доставки. Оплатите заказ - оформление доставки произойдет автоматически. Данные для отслеживания заказа поступят вам по указанным контактным данным.</p>
					<p>После получения вашего заказа мы начнем его собирать. Сбор заказа занимает 1-3 рабочих дня.</p>
					<Heading level={6} className="py-4">Оплата</Heading>
					<p className="pb-2">Оплата заказа осуществляется через сервис Ozon Pay. Ozon Pay поддерживает несколько способов оплаты - банковской картой, через Систему Быстрых Платежей, по QR-коду. Ozon Pay соответствует всем современным стандартам безопасности при проведении платежей.</p>
					{paymentCards.map((card, index) => {
						return (
							<div  key={index} className="flex justify-start items-center">
								<Image
									src={card.imageSrc}
									width={120}
									height={80}
									alt={card.imageDescription}
									className="w-30 max-w-full h-auto rounded-lg object-contain py-4"
								/>
						</div>
							)
					} )}
					<Heading level={6} className="py-4">Возврат</Heading>
					<p>Мы тщательно следим за качеством отгружаемой продукции, но если все же вы остались им недовольны, вы можете отказаться от получения заказа непосредственно в ПВЗ при получении заказа. Мы осуществим возврат денежных средств за товар в течение 3-х рабочих дней. <span className="font-semibold">Стоимость доставки возврату не подлежит.</span></p>
				</div>
			</div>
		</section>
	)
}