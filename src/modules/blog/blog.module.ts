import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
	BlogPost,
	BlogPostSchema,
} from '../../database/schemas/blog-post.schema';
import { BlogPostRepository } from '../../repositories/blog-post.repository';
import { BlogPostsService } from '../../services/blog-posts.service';
import { BlogPostsController } from '../../controllers/blog-posts.controller';

@Module({
	imports: [
		MongooseModule.forFeature([
			{ name: BlogPost.name, schema: BlogPostSchema },
		]),
	],
	controllers: [BlogPostsController],
	providers: [BlogPostRepository, BlogPostsService],
	exports: [BlogPostsService, BlogPostRepository],
})
export class BlogModule {}
