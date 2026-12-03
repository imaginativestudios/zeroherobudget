import { Link } from "react-router-dom";
import { Logo } from "@/components/Logo";
import { SEO } from "@/components/SEO";
import {
  HardDrive,
  Shield,
  RefreshCw,
  AlertTriangle,
  Download,
  Home,
  Smartphone,
  Globe,
  Trash2,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Database,
  Lock,
  Link2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

export default function DataPrivacyFAQ() {
  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="Data Privacy FAQ — Zero Hero"
        description="Learn how Zero Hero stores and protects your financial data, what syncs with your account, what stays in your browser, and how deletion works."
        path="/data-privacy"
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          "mainEntity": [
            {
              "@type": "Question",
              "name": "Where is my data stored?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "When you're signed in, your transactions and linked accounts are stored in your account on our servers (hosted by Supabase) so they're available on any device. Budgets, debts, subscriptions, and settings are saved only in this browser. In demo mode, everything stays only in your browser's localStorage on your device."
              }
            },
            {
              "@type": "Question",
              "name": "Is my data sent to any servers?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Only some of it. When you're signed in, your transactions and linked accounts are stored in our database (hosted by Supabase) so they're available on any device. Budgets, debts, subscriptions, and settings stay in this browser. In demo mode, nothing is sent to our servers — it stays in your browser."
              }
            },
            {
              "@type": "Question",
              "name": "Will my data still be there if I close the browser?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Yes. Your data is saved in your browser's permanent storage (localStorage) and persists across browser restarts and computer shutdowns. Transactions and linked accounts are also saved to your account on our servers, so they're there on any device."
              }
            },
            {
              "@type": "Question",
              "name": "How do I back up my data?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Go to the Data Management page, find the Backup & Restore section, and click Download Backup. The file contains all your transactions, budgets, debts, and subscriptions."
              }
            }
          ]
        }}
      />
      {/* Sticky Header */}
      <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex min-h-16 flex-wrap items-center justify-between gap-2 py-2">
          <Link to="/" className="flex items-center space-x-2">
            <Logo className="h-8" variant="dark" />
          </Link>
          <Link to="/data">
            <Button variant="outline" size="sm">
              <Database className="mr-2 h-4 w-4" />
              Data Management
            </Button>
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="container max-w-4xl py-12 space-y-12">
        {/* Hero Section */}
        <div className="text-center space-y-4">
          <div className="flex justify-center">
            <div className="rounded-full bg-primary/10 p-6">
              <Shield className="h-16 w-16 text-primary" />
            </div>
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-foreground">
            Your data, your control
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            How Zero Hero stores, protects, and lets you delete your financial data
          </p>
        </div>

        {/* Visual Explainer Card */}
        <Card className="bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20">
          <CardContent className="p-8">
            <div className="flex flex-col md:flex-row items-center justify-center gap-6 md:gap-8">
              <div className="flex flex-col items-center text-center">
                <div className="rounded-full bg-background p-4 shadow-lg">
                  <Smartphone className="h-10 w-10 text-primary" />
                </div>
                <p className="mt-2 font-medium text-sm">Your device</p>
                <p className="mt-1 max-w-40 text-xs text-muted-foreground">Works offline, kept when you sign out</p>
              </div>
              
              <ArrowRight className="h-6 w-6 text-primary hidden md:block" />
              <div className="h-6 w-0.5 bg-primary md:hidden" />
              
              <div className="flex flex-col items-center text-center">
                <div className="rounded-full bg-background p-4 shadow-lg">
                  <Database className="h-10 w-10 text-primary" />
                </div>
                <p className="mt-2 font-medium text-sm">Your account</p>
                <p className="mt-1 max-w-40 text-xs text-muted-foreground">Transactions and accounts, stored securely</p>
              </div>
              
              <ArrowRight className="h-6 w-6 text-primary hidden md:block" />
              <div className="h-6 w-0.5 bg-primary md:hidden" />
              
              <div className="flex flex-col items-center text-center">
                <div className="rounded-full bg-background p-4 shadow-lg">
                  <Lock className="h-10 w-10 text-primary" />
                </div>
                <p className="mt-2 font-medium text-sm">Your control</p>
                <p className="mt-1 max-w-40 text-xs text-muted-foreground">Shared only with the services you use, never sold</p>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-4 text-sm">
              <Link to="/privacy#data-sharing" className="flex items-center gap-2 text-primary hover:underline">
                <Shield className="h-5 w-5" />
                <span>Never sold or used for ads</span>
              </Link>
              <Link to="/privacy#data-retention" className="flex items-center gap-2 text-primary hover:underline">
                <Trash2 className="h-5 w-5" />
                <span>Delete your account and data</span>
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* The Simple Answer */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-3">
              <CheckCircle2 className="h-6 w-6 text-primary" />
              The Short Answer
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-lg">
              <strong>Yes, your data will still be there</strong> when you close your browser and come back later. 
              Here's why:
            </p>
            <p className="text-muted-foreground">
              When you're signed in, your transactions and linked accounts are saved to your account on our
              servers, so they're there when you come back — on any device. Your budgets, debts, subscriptions,
              and settings are saved in this browser's storage, and signing out doesn't delete them. In demo
              mode (no account), everything is saved only in your browser's storage on that device.
            </p>
          </CardContent>
        </Card>

        {/* FAQ Sections */}
        <div className="space-y-8">
          {/* How Data is Stored */}
          <section>
            <div className="flex items-center gap-3 mb-4">
              <HardDrive className="h-6 w-6 text-primary" />
              <h2 className="text-2xl font-bold text-foreground">How Your Data is Stored</h2>
            </div>
            <Accordion type="single" collapsible className="w-full">
              <AccordionItem value="where-stored">
                <AccordionTrigger>Where is my data stored?</AccordionTrigger>
                <AccordionContent>
                  <p className="mb-3">
                    When you're signed in, your transactions and linked accounts are stored in your account on
                    our Supabase-hosted database. Your budgets, debts, subscriptions, and settings are saved
                    only in this browser. In demo mode, everything is stored only in this browser.
                  </p>
                  <p className="text-muted-foreground">
                    Your browser keeps Zero Hero's working copy separate from other sites you visit.
                  </p>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="sent-to-servers">
                <AccordionTrigger>Is my data sent to any servers?</AccordionTrigger>
                <AccordionContent>
                  <p className="mb-3">
                    <strong>Only some of it, when you're signed in.</strong> Your transactions and linked
                    accounts are stored in our database (hosted by Supabase) so they're available on any
                    device. Budgets, debts, subscriptions, and settings stay in this browser.
                  </p>
                  <p className="text-muted-foreground">
                    In demo mode, nothing is sent to our servers — everything stays in your browser's storage
                    on your device.
                  </p>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="what-is-localstorage">
                <AccordionTrigger>What is "localStorage" in simple terms?</AccordionTrigger>
                <AccordionContent>
                  <p className="mb-3">
                    In demo mode, localStorage holds your data. When you're signed in, it holds your budgets,
                    debts, subscriptions, and settings, plus a working copy that helps Zero Hero load quickly
                    and work offline. Every browser has its own storage area.
                  </p>
                  <ul className="list-disc list-inside text-muted-foreground space-y-1">
                    <li>The browser stores it on this device, kept separately for each account</li>
                    <li>It survives browser restarts and computer shutdowns</li>
                    <li>Each website gets its own separate space</li>
                    <li>Only the website that saved the data can read it back</li>
                  </ul>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </section>

          {/* Data Persistence */}
          <section>
            <div className="flex items-center gap-3 mb-4">
              <RefreshCw className="h-6 w-6 text-primary" />
              <h2 className="text-2xl font-bold text-foreground">Data Persistence</h2>
            </div>
            <Accordion type="single" collapsible className="w-full">
              <AccordionItem value="close-browser">
                <AccordionTrigger>Will my data still be there if I close the browser?</AccordionTrigger>
                <AccordionContent>
                  <p className="mb-3">
                    <strong>Yes!</strong> Your data is saved in your browser's permanent storage (localStorage). 
                    This means you can:
                  </p>
                  <ul className="list-disc list-inside text-muted-foreground space-y-1">
                    <li>Close the browser tab ✓</li>
                    <li>Quit the browser completely ✓</li>
                    <li>Shut down your computer ✓</li>
                    <li>Come back days or weeks later ✓</li>
                  </ul>
                  <p className="mt-3 text-muted-foreground">
                    Your budgets, transactions, and debts will all be right where you left them.
                  </p>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="restart-computer">
                <AccordionTrigger>What happens if I restart my computer?</AccordionTrigger>
                <AccordionContent>
                  <p>
                    Nothing changes! Your data persists through computer restarts, sleep mode, and shutdowns. 
                    When you open your browser again and visit Zero Hero, all your data will be there waiting for you.
                  </p>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="how-long-kept">
                <AccordionTrigger>How long is my data kept?</AccordionTrigger>
                <AccordionContent>
                  <p className="mb-3">
                    <strong>Indefinitely</strong>, as long as you don't manually clear your browser data. 
                    LocalStorage has no automatic expiration date.
                  </p>
                  <p className="text-muted-foreground">
                    Unlike cookies (which can expire), localStorage is designed for permanent storage. 
                    Your data will remain until you explicitly delete it or clear your browser cache.
                  </p>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </section>

          {/* Potential Data Loss */}
          <section>
            <div className="flex items-center gap-3 mb-4">
              <AlertTriangle className="h-6 w-6 text-warning" />
              <h2 className="text-2xl font-bold text-foreground">When You Could Lose Data</h2>
            </div>
            
            <Card className="mb-4 border-warning/30 bg-warning/5">
              <CardContent className="p-4">
                <p className="text-sm text-muted-foreground">
                  In demo mode, your data lives only on your device, and certain actions can permanently delete it.
                  <strong> If you use demo mode, we strongly recommend regular backups!</strong> Signed-in accounts
                  are stored on our servers and aren't affected by clearing your browser.
                </p>
              </CardContent>
            </Card>

            <Accordion type="single" collapsible className="w-full">
              <AccordionItem value="when-lose-data">
                <AccordionTrigger>When could I lose my data?</AccordionTrigger>
                <AccordionContent>
                  <p className="mb-3">Your data could be lost if you:</p>
                  <ul className="space-y-2">
                    <li className="flex items-start gap-2">
                      <XCircle className="h-4 w-4 text-destructive mt-1 flex-shrink-0" />
                      <span><strong>Clear your browser cache, cookies, or site data</strong> — this erases localStorage</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <XCircle className="h-4 w-4 text-destructive mt-1 flex-shrink-0" />
                      <span><strong>Use private/incognito browsing</strong> — data isn't saved between sessions</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <XCircle className="h-4 w-4 text-destructive mt-1 flex-shrink-0" />
                      <span><strong>Reinstall or reset your browser</strong> — this clears all browser data</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <XCircle className="h-4 w-4 text-destructive mt-1 flex-shrink-0" />
                      <span><strong>Use a different browser or device</strong> — data doesn't sync automatically</span>
                    </li>
                  </ul>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="clear-cache">
                <AccordionTrigger>What happens if I clear my browser cache?</AccordionTrigger>
                <AccordionContent>
                  <p className="mb-3">
                    If you clear <strong>all</strong> site data (sometimes called "cookies and other site data"), 
                    your Zero Hero data will be permanently deleted.
                  </p>
                  <p className="text-muted-foreground">
                    <strong>Tip:</strong> Most browsers let you clear cache while keeping site data. Look for options 
                    like "Clear browsing data" and uncheck "Cookies and other site data" to preserve your Zero Hero information.
                  </p>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="different-device">
                <AccordionTrigger>Can I access my data on another device?</AccordionTrigger>
                <AccordionContent>
                  <p className="mb-3">
                    When you're signed in, your transactions and linked accounts are available on any device
                    through your account. Budgets, debts, subscriptions, and settings stay in the browser where
                    you entered them. In demo mode, everything stays in this browser.
                  </p>
                  <p className="text-muted-foreground">
                    In demo mode, you can move it manually by creating a backup on one device and restoring it on
                    another through the <Link to="/data" className="text-primary hover:underline">Data Management</Link> page.
                  </p>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </section>

          {/* Protecting Your Data */}
          <section>
            <div className="flex items-center gap-3 mb-4">
              <Shield className="h-6 w-6 text-primary" />
              <h2 className="text-2xl font-bold text-foreground">Protecting Your Data</h2>
            </div>
            <Accordion type="single" collapsible className="w-full">
              <AccordionItem value="how-backup">
                <AccordionTrigger>How do I back up my data?</AccordionTrigger>
                <AccordionContent>
                  <ol className="list-decimal list-inside space-y-2 mb-3">
                    <li>Go to the <Link to="/data" className="text-primary hover:underline">Data Management</Link> page</li>
                    <li>Find the "Backup & Restore" section</li>
                    <li>Click "Download Backup"</li>
                    <li>Save the JSON file somewhere safe (like your Documents folder or cloud storage)</li>
                  </ol>
                  <p className="text-muted-foreground">
                    The backup file contains all your transactions, budgets, debts, and subscriptions in a 
                    single, portable file.
                  </p>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="how-restore">
                <AccordionTrigger>How do I restore from a backup?</AccordionTrigger>
                <AccordionContent>
                  <ol className="list-decimal list-inside space-y-2 mb-3">
                    <li>Go to the <Link to="/data" className="text-primary hover:underline">Data Management</Link> page</li>
                    <li>Find the "Backup & Restore" section</li>
                    <li>Click "Restore from Backup"</li>
                    <li>Select your backup JSON file</li>
                    <li>Confirm the restore</li>
                  </ol>
                  <p className="text-muted-foreground">
                    <strong>Note:</strong> Restoring will replace your current data with the backup data. 
                    Consider creating a fresh backup first if you have data you want to keep.
                  </p>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="how-often-backup">
                <AccordionTrigger>How often should I back up?</AccordionTrigger>
                <AccordionContent>
                  <p className="mb-3">We recommend backing up:</p>
                  <ul className="list-disc list-inside text-muted-foreground space-y-1">
                    <li><strong>Weekly</strong> — if you're actively tracking finances</li>
                    <li><strong>After major updates</strong> — when you add lots of transactions or debts</li>
                    <li><strong>Before clearing browser data</strong> — always back up first!</li>
                    <li><strong>Before switching devices</strong> — so you can restore on the new device</li>
                  </ul>
                  <p className="mt-3 text-muted-foreground">
                    Zero Hero will remind you if your backup is more than 7 days old.
                  </p>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </section>

          {/* Bank Account Linking */}
          <section>
            <div className="flex items-center gap-3 mb-4">
              <Link2 className="h-6 w-6 text-primary" />
              <h2 className="text-2xl font-bold text-foreground">Bank Account Linking</h2>
            </div>
            <Accordion type="single" collapsible className="w-full">
              <AccordionItem value="what-happens-link">
                <AccordionTrigger>What happens when I link a bank account?</AccordionTrigger>
                <AccordionContent>
                  <p className="mb-3">
                    When you link a bank account, you log in through <strong>Plaid</strong>, a trusted financial 
                    technology service used by thousands of apps. Plaid connects to your bank securely and sends 
                    us only basic account info:
                  </p>
                  <ul className="list-disc list-inside text-muted-foreground space-y-1">
                    <li>Account name and type (e.g., "Checking")</li>
                    <li>Last 4 digits of the account number</li>
                    <li>Current balance</li>
                    <li>Your bank's name</li>
                  </ul>
                  <p className="mt-3 text-muted-foreground">
                    When you're signed in, this data is stored in your account on our servers so it stays in sync
                    across your devices. In demo mode, it's stored only on your device.
                  </p>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="see-bank-login">
                <AccordionTrigger>Does Zero Hero see my bank login?</AccordionTrigger>
                <AccordionContent>
                  <p>
                    <strong>No.</strong> You log in directly through Plaid's secure interface. Your bank username 
                    and password are never sent to or stored by Zero Hero. We have no way to access your bank 
                    account directly.
                  </p>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="linked-data-stored">
                <AccordionTrigger>Where is my linked account data stored?</AccordionTrigger>
                <AccordionContent>
                  <p className="mb-3">
                    The same place as all your other financial data. Signed in: in your account on our servers,
                    with a working copy in your browser for offline use. Demo mode: only in your browser's
                    storage on your device.
                  </p>
                  <p className="text-muted-foreground">
                    This means the same backup and data-loss precautions apply. We recommend regular backups 
                    through the <Link to="/data" className="text-primary hover:underline">Data Management</Link> page.
                  </p>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="disconnect-bank">
                <AccordionTrigger>Can I disconnect my bank?</AccordionTrigger>
                <AccordionContent>
                  <p className="mb-3">
                    <strong>Yes, anytime.</strong> Go to the Accounts page and click "Disconnect" on any linked account. 
                    All data for that account will be permanently removed from your account and your device.
                  </p>
                  <p className="text-muted-foreground">
                    You can also revoke Plaid's access to your bank directly through{" "}
                    <a href="https://my.plaid.com" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                      my.plaid.com
                    </a>.
                  </p>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </section>
        </div>

        {/* Visual Data Lifecycle */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-3">
              <Globe className="h-6 w-6 text-primary" />
              Your Data Lifecycle
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col md:flex-row items-center justify-between gap-4 p-4">
              <div className="flex flex-col items-center text-center">
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                  <span className="text-xl font-bold text-primary">1</span>
                </div>
                <p className="mt-2 font-medium text-sm">Enter Data</p>
                <p className="text-xs text-muted-foreground">Add budgets, debts, transactions</p>
              </div>
              
              <ArrowRight className="h-6 w-6 text-muted-foreground hidden md:block" />
              
              <div className="flex flex-col items-center text-center">
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                  <span className="text-xl font-bold text-primary">2</span>
                </div>
                <p className="mt-2 font-medium text-sm">Saved Instantly</p>
                <p className="text-xs text-muted-foreground">Saved to your account</p>
              </div>
              
              <ArrowRight className="h-6 w-6 text-muted-foreground hidden md:block" />
              
              <div className="flex flex-col items-center text-center">
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                  <span className="text-xl font-bold text-primary">3</span>
                </div>
                <p className="mt-2 font-medium text-sm">Always Available</p>
                <p className="text-xs text-muted-foreground">Come back anytime</p>
              </div>
              
              <ArrowRight className="h-6 w-6 text-muted-foreground hidden md:block" />
              
              <div className="flex flex-col items-center text-center">
                <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center border-2 border-primary border-dashed">
                  <Download className="h-5 w-5 text-primary" />
                </div>
                <p className="mt-2 font-medium text-sm">Backup Regularly</p>
                <p className="text-xs text-muted-foreground">Recommended!</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Call to Action */}
        <Card className="bg-primary/5 border-primary/20">
          <CardContent className="p-8 text-center">
            <h3 className="text-2xl font-bold mb-2">Ready to protect your data?</h3>
            <p className="text-muted-foreground mb-6">
              Head to Data Management to create your first backup or restore from an existing one.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/data">
                <Button size="lg" className="w-full sm:w-auto">
                  <Database className="mr-2 h-5 w-5" />
                  Go to Data Management
                </Button>
              </Link>
              <Link to="/help">
                <Button variant="outline" size="lg" className="w-full sm:w-auto">
                  <Home className="mr-2 h-5 w-5" />
                  Help & Support
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}