"use client";
import { memo, useState, useEffect } from "react";
import Image from "next/image";
import { FaRegHeart } from "react-icons/fa6";
import { GitCompare } from "lucide-react";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { NavigationMenuDemo } from "./NavigationMenuDemo";
import Menu from "./Menu";
import { InspirationCategoryData } from "@/type/inspiration";
import Link from "@/components/ClusterLink";
import logo from "@/public/logo.png";
import { trackButtonClick, trackNavigation } from "@/lib/analytics";
import { getComparisonCount } from "@/lib/comparison";
import { useT } from "@/components/ClusterProvider";
import ClusterSwitcher from "@/components/ClusterSwitcher";

// Page Scroll Progress Bar Component
const PageScrollProgressBar = () => {
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      const windowHeight = window.innerHeight;
      const documentHeight = document.documentElement.scrollHeight;
      const scrollTop = window.scrollY;
      const scrollHeight = documentHeight - windowHeight;
      const progress = scrollHeight > 0 ? (scrollTop / scrollHeight) * 100 : 0;
      setScrollProgress(progress);
    };

    handleScroll(); // Initial calculation
    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div className="absolute bottom-0 left-0 right-0 h-[3px] overflow-hidden pointer-events-none z-50">
      <div
        className="h-full bg-gradient-to-r from-transparent via-primary to-transparent shadow-[0_0_10px_rgba(var(--primary),0.5)] transition-all duration-100 ease-out"
        style={{
          width: "100%",
          transform: `translateX(${scrollProgress - 100}%)`,
        }}
      />
    </div>
  );
};

interface NavBarProps {
  inspirationCategories: InspirationCategoryData[];
  placesCategories: InspirationCategoryData[];
}

const NavBar = ({ inspirationCategories, placesCategories }: NavBarProps) => {
  const t = useT();
  const [comparisonCount, setComparisonCount] = useState(0);
  const [isScrolled, setIsScrolled] = useState(false);

  // Handle scroll effect
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };

    // Check initial scroll position
    handleScroll();

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Update comparison count
  useEffect(() => {
    const updateCount = () => {
      setComparisonCount(getComparisonCount());
    };

    updateCount();
    window.addEventListener("comparisonUpdated", updateCount);
    window.addEventListener("storage", updateCount);

    return () => {
      window.removeEventListener("comparisonUpdated", updateCount);
      window.removeEventListener("storage", updateCount);
    };
  }, []);

  const handleLogoClick = () => {
    trackNavigation("Logo", "/");
  };

  const handleInquireClick = () => {
    trackButtonClick("Inquire", "NavBar", "/contact");
  };

  const handleComparisonClick = () => {
    trackButtonClick("Comparison", "NavBar", "/compare");
  };

  return (
    <nav
      data-season-accent="nav"
      className={`z-50 w-full fixed top-0 left-0 transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] ${isScrolled
          ? "h-[60px] sm:h-[65px] bg-background/70 backdrop-blur-xl border-b border-border/40 shadow-sm supports-[backdrop-filter]:bg-background/60"
          : "h-[70px] sm:h-[80px] bg-transparent border-b border-transparent"
        }`}
    >
      {/* Background Gradient Mesh for Premium Feel */}
      <div
        className={`absolute inset-0 bg-gradient-to-r from-background/0 via-background/50 to-background/0 pointer-events-none transition-opacity duration-500 ${isScrolled ? "opacity-100" : "opacity-0"
          }`}
      />

      {/* NavBar Content Container */}
      <div className="h-full w-full flex items-center justify-between px-3 sm:px-4 md:px-6 lg:px-10 max-w-[1920px] mx-auto relative">

        {/* Left Section - Mobile Menu (Mobile Only) */}
        <div className="flex items-center gap-2 lg:hidden z-10 flex-shrink-0">
          <Menu
            categories={inspirationCategories}
            placesTogCategorie={placesCategories}
          />
        </div>

        {/* Center/Left Section - Logo */}
        <Link
          href={"/"}
          className={`flex-shrink-0 z-10 transition-transform duration-500 lg:mr-auto ${
            isScrolled ? "scale-90 sm:scale-95" : "scale-100"
          } lg:relative lg:left-auto lg:translate-x-0 lg:mx-0`}
          onClick={handleLogoClick}
        >
          <Image
            src={logo}
            alt="ZoeHoliday Logo"
            className="w-[90px] sm:w-[120px] md:w-[140px] lg:w-[160px] h-auto object-contain"
            priority
          />
        </Link>

        {/* Center Section - Desktop Navigation (Desktop Only) */}
        <div className="hidden lg:flex flex-1 justify-center z-10 max-w-3xl absolute left-1/2 -translate-x-1/2">
          <NavigationMenuDemo
            categories={inspirationCategories}
            placesTogCategorie={placesCategories}
          />
        </div>

        {/* Right Section - Actions */}
        <div className="flex items-center gap-1 sm:gap-2 md:gap-3 flex-shrink-0 z-10">
          {/* Comparison: only shown once the visitor has added trips to compare */}
          {comparisonCount > 0 && (
          <Link href="/compare" onClick={handleComparisonClick} className="lg:block md:block sm:hidden">
            <Button
              size="icon"
              variant="ghost"
              className="hover:bg-primary/10 hover:text-primary transition-all duration-300 h-9 w-9 sm:h-10 sm:w-10 md:h-11 md:w-11 relative group rounded-full"
              title={t("nav.compare")}
              aria-label={t("nav.compare")}
            >
              <GitCompare
                className="w-[18px] h-[18px] sm:w-5 sm:h-5 text-foreground/80 group-hover:text-primary transition-colors"
              />
              {comparisonCount > 0 && (
                <Badge
                  variant="destructive"
                  className="absolute -top-1 -right-1 h-[18px] w-[18px] sm:h-5 sm:w-5 flex items-center justify-center p-0 text-[10px] sm:text-xs font-bold ring-2 ring-background animate-in zoom-in"
                >
                  {comparisonCount}
                </Badge>
              )}
            </Button>
          </Link>
          )}

          {/* Country / language */}
          <ClusterSwitcher className="hidden md:inline-flex" compact />

          {/* Inquiry CTA (the site has no accounts) */}
          <Link href="/contact" onClick={handleInquireClick} className="flex-shrink-0">
            <Button data-season-accent="button" className="px-2.5 sm:px-4 md:px-6 rounded-full text-xs sm:text-sm md:text-base h-8 sm:h-9 md:h-10 font-medium shadow-md hover:shadow-lg transition-all transform hover:-translate-y-0.5 bg-gradient-to-r from-primary to-amber-600 hover:from-primary/90 hover:to-amber-600/90 text-white border-0 whitespace-nowrap">
              {t("nav.inquire")}
            </Button>
          </Link>
        </div>
      </div>

      {/* Page Scroll Progress Bar */}
      <PageScrollProgressBar />
    </nav>
  );
};
export default memo(NavBar);
