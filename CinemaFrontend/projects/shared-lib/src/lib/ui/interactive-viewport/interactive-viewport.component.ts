import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  model,
  signal,
  ViewChild,
} from '@angular/core';

interface PointerPosition {
  x: number;
  y: number;
}

@Component({
  imports: [],
  selector: 'lib-interactive-viewport',
  styleUrl: './interactive-viewport.component.scss',
  templateUrl: './interactive-viewport.component.html',
})
export class InteractiveViewportComponent {
  @ViewChild('viewportContainer') viewportContainer!: ElementRef<HTMLDivElement>;
  @ViewChild('viewportContent') viewportContent!: ElementRef<HTMLDivElement>;
  private readonly destroyRef = inject(DestroyRef);

  canPan = input<boolean>(true);
  canScale = input<boolean>(true);
  scale = model<number>(1);

  widthInitialValue = 0;
  heightInitialValue = 0;

  minZoom = signal<number>(1);
  maxZoom = signal<number>(3.0);

  calculatedScale = computed(() => {
    return Math.min(
      this.maxZoom(),
      Math.max(this.minZoom(), this.maxZoom() * (this.scale() / 100)),
    );
  });

  translateX = 0;
  translateY = 0;

  private dragStartX = 0;
  private dragStartY = 0;
  private isDragging = false;
  private startX = 0;
  private startY = 0;
  private pointerCache: PointerEvent[] = [];
  private initialPinchDistance = -1;

  constructor() {
    effect(() => {
      const scale = this.scale();

      console.log('Scale changed:', scale);
    });
    afterNextRender(() => {
      const resizeObserver = new ResizeObserver(() => {
        this.fitToScreen();
      });

      resizeObserver.observe(this.viewportContainer.nativeElement);
      resizeObserver.observe(this.viewportContent.nativeElement);

      this.destroyRef.onDestroy(() => {
        resizeObserver.disconnect();
      });
    });
  }

  fitToScreen() {
    if (!this.viewportContainer || !this.viewportContent) return;

    const container = this.viewportContainer.nativeElement;
    const layout = this.viewportContent.nativeElement;

    if (layout.clientWidth === 0 || layout.clientHeight === 0) return;

    const scaleX = container.clientWidth / layout.clientWidth;
    const scaleY = container.clientHeight / layout.clientHeight;

    const fitScale = Math.min(scaleX, scaleY);

    const minZoom = fitScale * 0.9;
    const maxZoom = Math.max(3.0, fitScale * 4);

    if (minZoom == this.minZoom() && maxZoom == this.maxZoom()) {
      return;
    }

    this.minZoom.set(minZoom);
    this.maxZoom.set(maxZoom);

    if (this.minZoom() > this.maxZoom()) {
      this.maxZoom.set(this.minZoom() * 2);
    }

    this.translateX = 0;
    this.translateY = 0;

    this.clampBounds();
  }

  onWheel(event: WheelEvent) {
    event.preventDefault();
    const zoomIntensity = 3;

    const nextScaleInput = event.deltaY < 0 ? zoomIntensity : -zoomIntensity;

    this.applyScaleAndClamp(nextScaleInput, { x: event.clientX, y: event.clientY });
  }

  onPointerDown(event: PointerEvent) {
    this.pointerCache.push(event);

    if (this.pointerCache.length === 1) {
      this.isDragging = true;
      this.startX = event.clientX;
      this.startY = event.clientY;

      this.dragStartX = event.clientX;
      this.dragStartY = event.clientY;
    } else if (this.pointerCache.length === 2) {
      this.isDragging = false;
      this.initialPinchDistance = this.getDistance(this.pointerCache[0], this.pointerCache[1]);
    }
  }

  onPointerMove(event: PointerEvent) {
    const index = this.pointerCache.findIndex((p) => p.pointerId === event.pointerId);
    if (index !== -1) {
      this.pointerCache[index] = event;
    }

    if (this.pointerCache.length === 1 && this.isDragging) {
      const moveX = Math.abs(event.clientX - this.dragStartX);
      const moveY = Math.abs(event.clientY - this.dragStartY);

      if (moveX > 10 || moveY > 10) {
        (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
      }
      const dx = event.clientX - this.startX;
      const dy = event.clientY - this.startY;

      this.moveByDeltas(dx, dy);

      this.startX = event.clientX;
      this.startY = event.clientY;

      this.clampBounds();
    } else if (this.pointerCache.length === 2) {
      const currentDistance = this.getDistance(this.pointerCache[0], this.pointerCache[1]);

      if (this.initialPinchDistance > 0) {
        const diff = currentDistance - this.initialPinchDistance;
        const intensity = diff * 0.2;
        const centerPoint = this.getCenterPoint(this.pointerCache[0], this.pointerCache[1]);

        this.applyScaleAndClamp(intensity, { x: centerPoint.x, y: centerPoint.y });
      }
      this.initialPinchDistance = currentDistance;
    }
  }

  onPointerUp(event: PointerEvent) {
    this.pointerCache = this.pointerCache.filter((p) => p.pointerId !== event.pointerId);

    if (this.pointerCache.length === 1) {
      this.startX = this.pointerCache[0].clientX;
      this.startY = this.pointerCache[0].clientY;
      this.isDragging = false;
    } else {
      this.isDragging = false;
      this.initialPinchDistance = -1;
    }

    this.clampBounds();
  }

  private getDistance(p1: PointerEvent, p2: PointerEvent) {
    return Math.hypot(p1.clientX - p2.clientX, p1.clientY - p2.clientY);
  }

  private getCenterPoint(p1: PointerEvent, p2: PointerEvent): PointerPosition {
    return {
      x: (p1.clientX + p2.clientX) / 2,
      y: (p1.clientY + p2.clientY) / 2,
    };
  }

  onSliderChange(event: Event) {
    const slider = event.target as HTMLInputElement;

    this.scale.set(parseFloat(slider.value) / 100);

    this.applyScaleAndClamp(1);
  }

  private moveByDeltas(dx: number, dy: number) {
    if(!this.canPan()) return;

    this.translateX += dx / this.calculatedScale();
    this.translateY += dy / this.calculatedScale();
    this.clampBounds();
  }

  private applyScaleAndClamp(intensity: number, atPosition?: PointerPosition) {
    if(!this.canScale()) return;

    const oldScale = this.calculatedScale();
    this.scale.set(Math.max(1, Math.min(this.scale() + intensity, 100)));
    const newScale = this.calculatedScale();

    if(atPosition && newScale !== oldScale) {
      const container = this.viewportContainer.nativeElement;
      const rect = container.getBoundingClientRect();

      const relativeX = atPosition?.x - rect.left - rect.width / 2;
      const relativeY = atPosition?.y - rect.top - rect.height / 2;

      const scaleDiff = 1 / newScale - 1 / oldScale;

      this.translateX += relativeX * scaleDiff;
      this.translateY += relativeY * scaleDiff;
    }

    this.clampBounds();
  }

  private clampBounds() {
    if (!this.viewportContainer || !this.viewportContent) return;

    const container = this.viewportContainer.nativeElement;
    const layout = this.viewportContent.nativeElement;

    let scaleTolerance = 1;
    if (this.isDragging) {
      scaleTolerance = 1.2;
    }

    const scaledWidth = layout.clientWidth * this.calculatedScale() * scaleTolerance;
    const scaledHeight = layout.clientHeight * this.calculatedScale() * scaleTolerance;

    const limitX = Math.max(0, (scaledWidth - container.clientWidth) / 2) / this.calculatedScale();
    const limitY = Math.max(0, (scaledHeight - container.clientHeight) / 2) / this.calculatedScale();

    this.translateX = Math.max(-limitX, Math.min(this.translateX, limitX));
    this.translateY = Math.max(-limitY, Math.min(this.translateY, limitY));
  }
}
function ModelSignal<T>(arg0: number) {
  throw new Error('Function not implemented.');
}

