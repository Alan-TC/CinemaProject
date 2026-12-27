import { ComponentFixture, TestBed } from '@angular/core/testing';
import { InteractiveViewportComponent } from './interactive-viewport.component';

describe('InteractiveViewportComponent', () => {
  let component: InteractiveViewportComponent;
  let fixture: ComponentFixture<InteractiveViewportComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InteractiveViewportComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(InteractiveViewportComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
