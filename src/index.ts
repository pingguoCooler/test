import 'reflect-metadata';
import { AppDataSource } from './config/database';
import { config } from './config/env';
import app from './app';
import { TenantService } from './services/TenantService';
import { TenantLevel } from './entities/Tenant';

async function initializeDefaultTenant() {
  const tenantService = new TenantService();

  try {
    const existingPlatform = await tenantService.getTenantByCode(
      config.app.defaultPlatformCode
    );

    if (!existingPlatform) {
      console.log('Creating default platform tenant...');
      await tenantService.createTenant({
        name: config.app.defaultPlatformName,
        code: config.app.defaultPlatformCode,
        level: TenantLevel.PLATFORM,
        description: 'Default platform tenant',
      });
      console.log('Default platform tenant created successfully');
    } else {
      console.log('Default platform tenant already exists');
    }
  } catch (error) {
    console.error('Error initializing default tenant:', error);
  }
}

async function bootstrap() {
  try {
    console.log('Initializing database connection...');
    await AppDataSource.initialize();
    console.log('Database connected successfully');

    await initializeDefaultTenant();

    const port = config.port;
    app.listen(port, () => {
      console.log(`Server is running on port ${port}`);
      console.log(`Environment: ${config.nodeEnv}`);
      console.log(`Health check: http://localhost:${port}/health`);
    });
  } catch (error) {
    console.error('Error starting server:', error);
    process.exit(1);
  }
}

bootstrap();
