import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { ManufacturerAdminController } from './manufacturer-admin.controller';
import { ManufacturerAdminService } from './manufacturer-admin.service';
import { ManufacturerSearchModule } from './manufacturer-search.module';

@Module({
  imports: [AuthModule, ManufacturerSearchModule],
  controllers: [ManufacturerAdminController],
  providers: [ManufacturerAdminService],
})
export class ManufacturerAdminModule {}
