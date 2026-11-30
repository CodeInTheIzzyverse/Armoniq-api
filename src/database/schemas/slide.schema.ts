import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type SlideDocument = Slide & Document;

@Schema({
	timestamps: true,
	collection: 'slides',
})
export class Slide {
	@Prop({ type: String, required: true, trim: true })
	title!: string;

	@Prop({ type: String, trim: true })
	description?: string;

	@Prop({ type: String, required: true })
	image!: string;

	@Prop({ type: String, trim: true })
	link?: string;

	@Prop({ type: String, trim: true })
	ctaText?: string;

	@Prop({ type: String, trim: true })
	ctaLink?: string;

	@Prop({ type: Number, required: true, default: 0 })
	order!: number;

	@Prop({ type: Boolean, default: true })
	isActive!: boolean;

	createdAt!: Date;
	updatedAt!: Date;
}

export const SlideSchema = SchemaFactory.createForClass(Slide);

SlideSchema.index({ order: 1, isActive: 1 });
SlideSchema.index({ createdAt: -1 });
