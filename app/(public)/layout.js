import PublicNav from '@/components/layout/PublicNav.jsx';
import Footer from '@/components/layout/Footer.jsx';
export default function PublicLayout({children}){
 return <><PublicNav/><main>{children}</main><Footer/></>;
}
