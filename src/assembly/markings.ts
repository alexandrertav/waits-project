import * as THREE from 'three';

export function createMarkings() {
  function print(width: number, height: number, draw: (ink: CanvasRenderingContext2D, width: number, height: number) => void) {
    const image = document.createElement('canvas');
    image.width = width;
    image.height = height;
    const ink = image.getContext('2d');
    if (!ink) throw new Error('A 2D canvas is required for assembly markings');
    draw(ink, width, height);
    const map = new THREE.CanvasTexture(image);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    return new THREE.MeshStandardMaterial({ map, roughness: 0.62, transparent: true, alphaTest: 0.08, depthWrite: false });
  }

  function circle(ink: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string) {
    ink.beginPath();
    ink.fillStyle = color;
    ink.arc(x, y, radius, 0, Math.PI * 2);
    ink.fill();
  }

  const poalab = print(768, 96, (ink, width, height) => {
    ink.fillStyle = '#f4f4ef';
    ink.beginPath();
    ink.roundRect(2, 2, width - 4, height - 4, 42);
    ink.fill();
    const emblem = ['#c94043', '#235b9f', '#29926e'];
    for (let i = 0; i < emblem.length; i++) {
      const angle = -Math.PI / 2 + i * Math.PI * 2 / 3;
      ink.strokeStyle = emblem[i];
      ink.lineWidth = 8;
      ink.beginPath();
      ink.arc(49, 48, 30, angle - 0.93, angle + 0.93);
      ink.stroke();
      circle(ink, 49 + Math.cos(angle) * 16, 48 + Math.sin(angle) * 16, 9, emblem[i]);
    }
    ink.save();
    ink.translate(94, 71);
    ink.scale(1.67, 1);
    ink.font = '600 82px Arial, sans-serif';
    ink.fillStyle = '#233e85';
    ink.fillText('POA', 0, 0);
    const offset = ink.measureText('POA').width + 3;
    ink.strokeStyle = '#233e85';
    ink.lineWidth = 4.5;
    ink.strokeText('LAB', offset, 0);
    ink.restore();
  });

  const network = print(640, 264, (ink, width, height) => {
    ink.fillStyle = '#f2f2ec';
    ink.fillRect(0, 0, width, height);
    ink.strokeStyle = '#8d99a0';
    ink.lineWidth = 4;
    ink.strokeRect(9, 9, width - 18, height - 18);
    ink.fillStyle = '#253649';
    ink.font = 'bold 32px Arial, sans-serif';
    ink.fillText('Water quality monitoring network', 29, 57, 582);
    ink.fillRect(30, 73, 577, 4);
    ['#2b8b7a', '#3b79b2', '#cf4c4d', '#d18b49'].forEach((color, index) => {
      const x = 55 + index * 47;
      circle(ink, x, 112, 17, color);
      circle(ink, x, 110, 5, '#f2f2ec');
    });
    ink.fillStyle = '#324456';
    ink.font = '24px Arial, sans-serif';
    ink.fillText('Powered by', 365, 119);
    ink.font = 'bold 36px Arial, sans-serif';
    ink.fillText('CloudIA', 486, 124, 119);
    ink.fillStyle = '#263447';
    ink.font = 'bold 39px Arial, sans-serif';
    ink.fillText('CNPq', 36, 191);
    ink.font = 'bold 22px Arial, sans-serif';
    ink.fillText('IFRS', 229, 190);
    ink.fillStyle = '#9ca5a7';
    ink.fillRect(30, 209, 575, 3);
    ink.fillRect(30, 228, 473, 3);
  });

  function lettering(label: string, color = '#e7eae6') {
    return print(384, 96, (ink, width) => {
      ink.textAlign = 'center';
      ink.fillStyle = color;
      ink.font = 'bold 58px Arial, sans-serif';
      ink.fillText(label, width / 2, 69, width - 12);
    });
  }

  return { poalab, network, lettering };
}
