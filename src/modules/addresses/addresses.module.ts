import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Address, AddressSchema } from '../../database/schemas/address.schema';
import { AddressRepository } from '../../repositories/address.repository';
import { AddressesService } from '../../services/addresses.service';
import { AddressesController } from '../../controllers/addresses.controller';
import { GoogleMapsModule } from '../../integrations/google-maps/google-maps.module';

@Module({
	imports: [
		MongooseModule.forFeature([
			{ name: Address.name, schema: AddressSchema },
		]),
		GoogleMapsModule,
	],
	controllers: [AddressesController],
	providers: [AddressRepository, AddressesService],
	exports: [AddressRepository, AddressesService],
})
export class AddressesModule {}
