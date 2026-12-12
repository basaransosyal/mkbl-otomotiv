import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { INITIAL_GALLERY_SLIDES, getGallerySlidesStore, setGallerySlidesStore, GallerySlideItem } from '@/lib/data';
import { getCachedServerGallery, invalidateServerGallery } from '@/lib/serverCache';

export async function GET() {
  const slides = await getCachedServerGallery();
  return NextResponse.json(slides);
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const newSlideData = {
      id: body.id || `slide-${Date.now()}`,
      vehicleId: body.vehicleId || 'karea-fit',
      title: body.title || 'Yeni Galeri Görseli',
      subtitle: body.subtitle || '',
      description: body.description || '',
      tagText: body.tagText || 'Karea Özel Donanım',
      imageUrl: body.imageUrl || '/images/karea_official_1.jpg',
      order: Number(body.order) || 0,
      isPublished: body.isPublished !== undefined ? body.isPublished : true,
    };

    try {
      const created = await prisma.gallerySlide.create({
        data: newSlideData,
      });
      invalidateServerGallery();
      return NextResponse.json(created, { status: 201 });
    } catch (dbErr) {
      console.warn('Prisma gallery create error:', dbErr);
      const store = getGallerySlidesStore();
      store.push(newSlideData);
      setGallerySlidesStore(store);
      return NextResponse.json(newSlideData, { status: 201 });
    }
  } catch (error) {
    console.error('POST /api/gallery error:', error);
    return NextResponse.json({ error: 'Galeri slaydı oluşturulamadı.' }, { status: 500 });
  }
}
