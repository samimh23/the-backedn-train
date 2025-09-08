import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import cookieParser from 'cookie-parser';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  
  // Enable cookie parser middleware
  app.use(cookieParser());
  
  // Enable CORS with credentials
  app.enableCors({
    origin: ['http://localhost:3000', 'http://localhost:8080'], // Add your React app URLs
    credentials: true, // This is crucial for cookies
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });
  
  await app.listen(3001); // Or whatever port your NestJS runs on
  console.log('NestJS server running on http://localhost:3001');
}
bootstrap();