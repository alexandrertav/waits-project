import ExplorerRail, { type NavigationLocation } from './explorer-rail';
import './reference.css';

type ReferencePageProps = NavigationLocation & {
  content?: string;
  children?: React.ReactNode;
  className?: string;
};

export default function ReferencePage({ content, children, className = '', current, section }: ReferencePageProps) {
  return <div className="reference-background">
    <ExplorerRail current={current} section={section} />
    <main className={`reference-page ${className}`}>
      {content ? <div className="reference-content" dangerouslySetInnerHTML={{ __html: content }} /> : children}
    </main>
  </div>;
}
