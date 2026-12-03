import { llmsOutput } from '@/lib/llms';

export const dynamic = 'force-static';

export const GET = () => new Response(llmsOutput.index(), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
