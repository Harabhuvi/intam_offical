import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EnquiryEntity } from './enquiry.entity';
import { EnquiriesService } from './enquiries.service';
import { EnquiriesController } from './enquiries.controller';
import { ENQUIRY_SERVICE } from './interfaces/enquiry-service.interface';
import { EnquiryProcessorService } from './dsa/enquiry-processor.service';

/**
 * DSA wiring:
 *  - EnquiryProcessorService: CircularQueue<EnquiryJob> for O(1) FIFO async processing.
 *                              Spam guard Map<email, lastEnqueuedAt> (60-second cooldown).
 *                              Three-step pipeline: persist → confirm email → notify admin.
 *                              OnModuleInit/Destroy manages the setInterval worker loop.
 */
@Module({
  imports: [TypeOrmModule.forFeature([EnquiryEntity])],
  providers: [
    EnquiriesService,
    { provide: ENQUIRY_SERVICE, useClass: EnquiriesService },
    EnquiryProcessorService,
  ],
  controllers: [EnquiriesController],
  exports: [EnquiriesService, ENQUIRY_SERVICE, EnquiryProcessorService],
})
export class EnquiriesModule {}
