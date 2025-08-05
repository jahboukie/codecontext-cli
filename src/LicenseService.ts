/**
 * CodeContextPro CLI License Service
 * Polar.sh integration for $99 one-time perpetual license
 */

import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';
import * as os from 'os';

export interface License {
    active: boolean;
    key: string;
    email: string;
    machineId: string;
    activatedAt: string;
    expiresAt: string | null; // null for perpetual
    tier: 'pro';
}

export class LicenseService {
    private projectPath: string;
    private licenseFile: string;
    private machineId: string;

    // Polar.sh Product ID for $99 one-time license
    private readonly POLAR_PRODUCT_ID = '44812313-eccf-406d-94b7-018f69c4e500';
    private readonly POLAR_API_URL = 'https://api.polar.sh/v1';

    constructor(projectPath: string) {
        this.projectPath = projectPath;
        this.licenseFile = path.join(projectPath, '.codecontext', 'license.json');
        this.machineId = this.generateMachineId();
    }

    private generateMachineId(): string {
        // Generate unique machine identifier
        const hostname = os.hostname();
        const platform = os.platform();
        const arch = os.arch();
        const cpus = os.cpus();
        
        const machineInfo = `${hostname}-${platform}-${arch}-${cpus.length}-${cpus[0]?.model || 'unknown'}`;
        return crypto.createHash('sha256').update(machineInfo).digest('hex').substring(0, 32);
    }

    async getCurrentLicense(): Promise<License | null> {
        try {
            if (!fs.existsSync(this.licenseFile)) {
                return null;
            }

            const licenseData = JSON.parse(fs.readFileSync(this.licenseFile, 'utf8'));
            
            // Validate license structure
            if (!licenseData.key || !licenseData.email || !licenseData.machineId) {
                return null;
            }

            // Check if license is for this machine
            if (licenseData.machineId !== this.machineId) {
                throw new Error('License is not valid for this machine. Each license is valid for one machine only.');
            }

            return licenseData as License;
        } catch (error) {
            console.error('Error reading license:', error instanceof Error ? error.message : String(error));
            return null;
        }
    }

    async validateLicense(licenseKey: string): Promise<{ valid: boolean; error?: string }> {
        try {
            // Call Polar.sh API to validate license
            const response = await fetch(`${this.POLAR_API_URL}/licenses/validate`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    license_key: licenseKey,
                    product_id: this.POLAR_PRODUCT_ID,
                    machine_id: this.machineId
                })
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({})) as any;
                return {
                    valid: false,
                    error: errorData.message || `Validation failed: ${response.status}`
                };
            }

            const validationResult = await response.json() as any;
            return { valid: validationResult.valid };

        } catch (error) {
            return {
                valid: false,
                error: `License validation failed: ${error instanceof Error ? error.message : String(error)}`
            };
        }
    }

    async activateLicense(licenseKey: string, email: string): Promise<License> {
        if (!licenseKey || !email) {
            throw new Error('License key and email are required');
        }

        // Validate license with Polar.sh
        const validation = await this.validateLicense(licenseKey);
        if (!validation.valid) {
            throw new Error(validation.error || 'Invalid license key');
        }

        // Create license object
        const license: License = {
            active: true,
            key: licenseKey,
            email: email,
            machineId: this.machineId,
            activatedAt: new Date().toISOString(),
            expiresAt: null, // Perpetual license
            tier: 'pro'
        };

        // Save license to file
        await this.saveLicense(license);

        return license;
    }

    private async saveLicense(license: License): Promise<void> {
        // Ensure .codecontext directory exists
        const dir = path.dirname(this.licenseFile);
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }

        // Save license file
        fs.writeFileSync(this.licenseFile, JSON.stringify(license, null, 2));
        
        // Set restrictive permissions (owner read/write only)
        try {
            fs.chmodSync(this.licenseFile, 0o600);
        } catch (error) {
            // Ignore chmod errors on Windows
        }
    }

    async purchaseLicense(email: string): Promise<{ success: boolean; checkoutUrl?: string; error?: string }> {
        try {
            // Create Polar.sh checkout session
            const response = await fetch(`${this.POLAR_API_URL}/checkouts`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    product_id: this.POLAR_PRODUCT_ID,
                    customer_email: email,
                    success_url: 'https://codecontextpro.com/license-activated',
                    cancel_url: 'https://codecontextpro.com/purchase-cancelled',
                    metadata: {
                        machine_id: this.machineId,
                        cli_version: '2.0.0'
                    }
                })
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({})) as any;
                return {
                    success: false,
                    error: errorData.message || 'Failed to create checkout session'
                };
            }

            const checkout = await response.json() as any;
            return {
                success: true,
                checkoutUrl: checkout.url
            };

        } catch (error) {
            return {
                success: false,
                error: `Purchase failed: ${error instanceof Error ? error.message : String(error)}`
            };
        }
    }

    isLicenseRequired(): boolean {
        // Always require license for production use
        return process.env.NODE_ENV !== 'development';
    }

    async checkLicenseStatus(): Promise<{ 
        licensed: boolean; 
        message: string; 
        license?: License 
    }> {
        // In development mode, allow usage without license
        if (!this.isLicenseRequired()) {
            return {
                licensed: true,
                message: 'Development mode - license not required'
            };
        }

        const license = await this.getCurrentLicense();
        
        if (!license) {
            return {
                licensed: false,
                message: 'No license found. Purchase a license to use CodeContextPro CLI.'
            };
        }

        if (!license.active) {
            return {
                licensed: false,
                message: 'License is inactive. Please contact support.'
            };
        }

        // Validate license periodically (every 7 days)
        const lastValidation = new Date(license.activatedAt);
        const daysSinceValidation = (Date.now() - lastValidation.getTime()) / (1000 * 60 * 60 * 24);
        
        if (daysSinceValidation > 7) {
            const validation = await this.validateLicense(license.key);
            if (!validation.valid) {
                return {
                    licensed: false,
                    message: 'License validation failed. Please check your internet connection or contact support.'
                };
            }
        }

        return {
            licensed: true,
            message: `Licensed to ${license.email} (Perpetual Pro License)`,
            license
        };
    }

    getMachineId(): string {
        return this.machineId;
    }
}
