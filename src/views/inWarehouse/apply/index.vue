<template>
  <div class="app-container list-page inWarehouse-apply-page" :class="{ 'is-modal-open': open }">
    <div class="form-fields-container list-query-panel" v-show="showSearch">
      <el-form :model="queryParams" ref="queryForm" size="small" :inline="true" class="query-form">
        <el-row :gutter="16" class="query-row-first">
          <el-col :span="24" class="query-row-first-inner">
            <el-input
              v-model="queryParams.billNo"
              placeholder="入库单号"
              clearable
              class="apply-query-input apply-query-field"
              @keyup.enter.native="handleQuery"
            />
            <div class="query-select-wrapper more-search-select-wrap apply-query-field">
              <SelectSupplier v-model="queryParams.supplerId"/>
            </div>
            <div class="query-select-wrapper more-search-select-wrap apply-query-field">
              <SelectWarehouse v-model="queryParams.warehouseId" :excludeWarehouseType="['高值', '设备']" placeholder="仓库"/>
            </div>
            <el-input
              v-model="queryParams.refBillNo"
              placeholder="引用单号"
              clearable
              class="apply-query-input apply-query-field"
              @keyup.enter.native="handleQuery"
            />
            <div class="query-actions">
              <el-button type="primary" size="small" icon="el-icon-search" class="spd-btn spd-btn--primary" @click="handleQuery">搜索</el-button>
              <el-button size="small" icon="el-icon-refresh" class="spd-btn spd-btn--secondary" @click="resetQuery">重置</el-button>
            </div>
          </el-col>
        </el-row>

        <el-row :gutter="16" class="query-row-second">
          <el-col :span="24" class="query-row-second-inner">
            <el-form-item class="query-date-range-form-item query-item-inline">
              <el-radio-group v-model="queryParams.dateQueryType" size="small" class="apply-date-type-group">
                <el-radio-button label="bill">制单日期</el-radio-button>
                <el-radio-button label="audit">审核日期</el-radio-button>
              </el-radio-group>
              <el-date-picker
                v-model="queryParams.beginDate"
                type="datetime"
                value-format="yyyy-MM-dd HH:mm:ss"
                placeholder="起始日期"
                clearable
                class="query-date-picker apply-query-date"
              />
              <span class="query-date-sep">至</span>
              <el-date-picker
                v-model="queryParams.endDate"
                type="datetime"
                value-format="yyyy-MM-dd HH:mm:ss"
                placeholder="截止日期"
                clearable
                class="query-date-picker apply-query-date"
              />
            </el-form-item>
            <el-form-item prop="billStatus" class="query-item-inline query-item-status">
              <el-select v-model="queryParams.billStatus" placeholder="单据状态"
                         clearable class="apply-query-field">
                <el-option v-for="dict in dict.type.biz_status"
                           :key="dict.value"
                           :label="dict.label"
                           :value="dict.value"
                           v-if="dict.label !== '待审核'"
                />
              </el-select>
            </el-form-item>
            <el-form-item label="被引用状态" label-width="88px" class="query-item-inline query-item-doc-ref">
              <el-select v-model="queryParams.params.docRefStatus" clearable placeholder="全部" class="apply-query-field">
                <el-option v-for="o in docRefStatusOptions" :key="o.value" :label="o.label" :value="o.value" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
    </div>

    <el-row :gutter="0" class="mb8 list-toolbar">
      <div class="list-toolbar-left">
        <el-button
          type="primary"
          size="small"
          icon="el-icon-plus"
          class="spd-btn spd-btn--primary"
          @click="handleAdd"
          v-hasPermi="['inWarehouse:apply:add']"
        >新增</el-button>
        <el-button
          type="warning"
          size="small"
          icon="el-icon-download"
          class="spd-btn"
          @click="handleExport"
          v-hasPermi="['inWarehouse:apply:export']"
        >导出</el-button>
      </div>
      <div class="list-toolbar-right">
        <right-toolbar :showSearch.sync="showSearch" @queryTable="getList"></right-toolbar>
      </div>
    </el-row>

    <div class="apply-table-panel" ref="tablePanel">
    <el-table ref="applyMainTable" v-loading="loading" :data="warehouseList" class="table-compact apply-main-table"
              row-key="id"
              :row-class-name="applyMainRowClassName"
              @selection-change="handleSelectionChange"
              @row-dblclick="handleMainRowDblclick"
              :height="mainTableHeight" border stripe>
      <el-table-column type="selection" width="55" align="center" :reserve-selection="true" class-name="apply-select-col" />
      <el-table-column label="序号" align="center" prop="index" width="55" show-overflow-tooltip resizable class-name="apply-index-col" />
      <el-table-column
        label="入库单号"
        align="left"
        header-align="center"
        prop="billNo"
        width="160"
        show-overflow-tooltip
        resizable
        sortable
        class-name="apply-col-billno"
      >
        <template slot-scope="scope">
          <el-button type="text" @click="handleView(scope.row)">
            <span>{{ scope.row.billNo }}</span>
          </el-button>
        </template>
      </el-table-column>
      <el-table-column
        label="供应商"
        align="left"
        header-align="center"
        prop="supplier.name"
        width="160"
        show-overflow-tooltip
        resizable
        sortable
        class-name="apply-col-supplier"
        label-class-name="list-th-accent"
        :sort-method="(a,b)=>sortByNested(a,b,'supplier.name')"
      />
      <el-table-column label="仓库" align="center" prop="warehouse.name" width="120" show-overflow-tooltip resizable sortable label-class-name="list-th-accent" :sort-method="(a,b)=>sortByNested(a,b,'warehouse.name')"/>
      <el-table-column label="金额" align="center" prop="totalAmount" width="110" show-overflow-tooltip resizable sortable label-class-name="list-th-accent">
        <template slot-scope="scope">
          <span v-if="scope.row.totalAmount">{{ scope.row.totalAmount | formatCurrency}}</span>
          <span v-else>--</span>
        </template>
      </el-table-column>
      <el-table-column label="制单人" align="center" prop="creater.nickName" width="90" show-overflow-tooltip resizable />
      <el-table-column label="制单日期" align="center" prop="billDate" width="160" show-overflow-tooltip resizable sortable>
        <template slot-scope="scope">
          <!-- 使用 createTime 显示实际创建时间，包含时分秒 -->
          <span v-if="scope.row.createTime">{{ parseTime(scope.row.createTime, '{y}-{m}-{d} {h}:{i}:{s}') }}</span>
          <span v-else-if="scope.row.billDate">{{ parseTime(scope.row.billDate, '{y}-{m}-{d} {h}:{i}:{s}') }}</span>
          <span v-else>--</span>
        </template>
      </el-table-column>
      <el-table-column label="单据状态" align="center" prop="billStatus" width="100" min-width="90" show-overflow-tooltip resizable>
        <template slot-scope="scope">
          <dict-tag :options="dict.type.biz_status" :value="scope.row.billStatus"/>
        </template>
      </el-table-column>
      <el-table-column label="审核人" align="center" prop="auditPerson.nickName" width="90" show-overflow-tooltip resizable/>
      <el-table-column label="审核日期" align="center" prop="auditDate" width="160" show-overflow-tooltip resizable sortable>
        <template slot-scope="scope">
          <span v-if="scope.row.auditDate">{{ parseTime(scope.row.auditDate, '{y}-{m}-{d} {h}:{i}:{s}') }}</span>
          <span v-else>--</span>
        </template>
      </el-table-column>
      <el-table-column label="发票号" align="center" prop="invoiceNumber" width="150" show-overflow-tooltip resizable>
        <template slot-scope="scope">
          <span>{{ scope.row.invoiceNumber || '--' }}</span>
        </template>
      </el-table-column>
      <el-table-column label="发票日期" align="center" prop="invoiceTime" width="180" show-overflow-tooltip resizable>
        <template slot-scope="scope">
          <span>{{ scope.row.invoiceTime || '--' }}</span>
        </template>
      </el-table-column>
      <el-table-column label="打印状态" align="center" width="100" show-overflow-tooltip resizable>
        <template slot-scope="scope">
          <el-tag v-if="scope.row.printDate" type="success" size="small">已打印</el-tag>
          <el-tag v-else type="info" size="small">未打印</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="打印人" align="center" prop="printPerson" width="120" show-overflow-tooltip resizable>
        <template slot-scope="scope">
          <span>{{ scope.row.printPerson || '--' }}</span>
        </template>
      </el-table-column>
      <el-table-column label="打印日期" align="center" prop="printDate" width="180" show-overflow-tooltip resizable>
        <template slot-scope="scope">
          <span v-if="scope.row.printDate">{{ parseTime(scope.row.printDate, '{y}-{m}-{d} {h}:{i}:{s}') }}</span>
          <span v-else>--</span>
        </template>
      </el-table-column>
      <el-table-column label="引用单号" align="center" prop="refBillNo" width="180" show-overflow-tooltip resizable/>
      <el-table-column label="被引用" align="center" prop="docRefStatus" width="100" show-overflow-tooltip resizable>
        <template slot-scope="scope">
          <el-tag v-if="scope.row.docRefStatus === 'NONE'" type="info" size="mini">未引用</el-tag>
          <el-tag v-else-if="scope.row.docRefStatus === 'PARTIAL'" type="warning" size="mini">部分引用</el-tag>
          <el-tag v-else-if="scope.row.docRefStatus === 'FULL'" type="success" size="mini">全部引用</el-tag>
          <span v-else>—</span>
        </template>
      </el-table-column>
      <el-table-column label="备注" align="center" prop="remark" show-overflow-tooltip resizable />
      <el-table-column label="操作" align="center" header-align="center" class-name="apply-action-col small-padding fixed-width" width="180">
        <template slot-scope="scope">
          <span style="white-space: nowrap; display: inline-block;">
            <el-button
              size="small"
              type="text"
              icon="el-icon-edit"
              @click="handleUpdate(scope.row)"
              v-hasPermi="['inWarehouse:apply:edit']"
              v-if="scope.row.billStatus != 2"
              style="padding: 0 5px; margin: 0;"
            >修改</el-button>
            <el-button
              size="small"
              type="text"
              icon="el-icon-delete"
              @click="handleDelete(scope.row)"
              v-hasPermi="['inWarehouse:apply:remove']"
              v-if="scope.row.billStatus != 2"
              style="padding: 0 5px; margin: 0;"
            >删除</el-button>
            <el-button
              size="small"
              type="text"
              icon="el-icon-printer"
              @click="handlePrint(scope.row,true)"
              v-if="scope.row.billStatus == 2"
              style="padding: 0 5px; margin: 0;"
            >打印</el-button>
            <el-button
              size="small"
              type="text"
              icon="el-icon-document"
              @click="handleShowEntryChangeLog(scope.row)"
              v-hasPermi="['inWarehouse:apply:query']"
              v-if="scope.row.billStatus == 2"
              style="padding: 0 5px; margin: 0;"
            >变更记录</el-button>
          </span>
        </template>
      </el-table-column>
    </el-table>

    <div
      class="apply-pagination-wrap apply-pager-bar"
      ref="paginationWrap"
      style="padding: 8px 14px; margin: 0; box-sizing: border-box;"
    >
      <div class="pagination-summary">
        <span class="summary-label">合计：</span>
        <span class="summary-text">总金额:</span>
        <span class="summary-amt">{{ listTotalAmtFormatted }}</span>
        <span class="summary-text">，当前页金额:</span>
        <span class="summary-amt">{{ pageTotalAmtFormatted }}</span>
      </div>
      <pagination
        :total="total"
        :page.sync="queryParams.pageNum"
        :limit.sync="queryParams.pageSize"
        :pager-count="7"
        @pagination="getList"
      />
    </div>
    </div>

    <!-- 方案 A：常驻挂载 + v-show，关窗先藏再异步 reset，避免 v-if 同步拆大树卡顿 -->
    <InWarehouseApplyEditDialog
      v-if="editDialogMounted"
      v-show="open"
      :key="editDialogKey"
      :title="title"
      :action="action"
    />

    <!-- 与出库申请 CK-添加明细 一致：页面级弹窗，标题贴顶 -->
    <SelectMaterialFilter
      v-if="DialogComponentShow"
      :DialogComponentShow="DialogComponentShow"
      :supplierValue="supplierValue"
      :warehouseValue="form.warehouseId"
      :useStkInventory="true"
      :useFixedNumberMaterialArchive="true"
      :hideStockDetailColumns="true"
      :hideSupplierFilter="true"
      modal-title="RK-添加明细"
      @closeDialog="closeDialog"
      @selectData="selectData"
    />

    <InWarehouseApplyPrintDialog v-if="modalObj.show" />
    <InWarehouseApplyChangeLogDialog v-if="entryChangeLogDialog.visible" />
    <InWarehouseApplyJsonDialog v-if="jsonViewer.visible" />
    <InWarehouseApplyDeliveryDialog v-if="deliveryMatchDialog.visible" />
  </div>
</template>

<script>
import { listWarehouse, getInWarehouse, delWarehouse, addWarehouse, updateWarehouse, auditWarehouse, createRkEntriesByDingdan, queryZsDelivery, createRkEntriesByDeliveryNo, listEntryChangeLog } from "@/api/warehouse/warehouse";
import { getMaterialByMainBarcode, jxTm } from "@/api/foundation/material";
import { getWarehouse } from "@/api/foundation/warehouse";
import SelectSupplier from '@/components/SelectModel/SelectSupplier';
import SelectWarehouse from '@/components/SelectModel/SelectWarehouse';
import SelectMaterialFilter from '@/components/SelectModel/SelectMaterialFilter';
import { buildInboundPrintRowFromDetail } from '@/views/inWarehouse/audit/inboundPrintRow'
import {STOCK_IN_TEMPLATE} from '@/utils/printData'
import { DOC_REF_STATUS_OPTIONS } from '@/utils/docRefStatus'
import {
  assertBillHasActiveEntriesForAudit,
  assertInboundBillEntriesHaveBatchAndExpiry,
  assertInboundBillEntriesUniqueBatchExpiry,
  assertInboundBillEntryDatesValid,
  confirmInboundNearExpiryWarn,
  resolveInboundRequireOptsFromWarehouse
} from '@/utils/billEntryValidate'
import { ZQ_TCM_TENANT } from '@/utils/msunHis'
import { normalizeCompactDateInput, readDatePickerInputValue } from '@/utils/compactDateInput'
import { assertWarehouseInboundEnabled } from '@/utils/warehouseInboundGuard'

export default {
  name: "Apply",
  dicts: ['biz_status','bill_type','way_status'],
  components: {
    SelectSupplier,
    SelectWarehouse,
    SelectMaterialFilter,
    InWarehouseApplyEditDialog: () => import('./components/InWarehouseApplyEditDialog'),
    InWarehouseApplyPrintDialog: () => import('./components/InWarehouseApplyPrintDialog'),
    InWarehouseApplyChangeLogDialog: () => import('./components/InWarehouseApplyChangeLogDialog'),
    InWarehouseApplyJsonDialog: () => import('./components/InWarehouseApplyJsonDialog'),
    InWarehouseApplyDeliveryDialog: () => import('./components/InWarehouseApplyDeliveryDialog')
  },
  directives: {
    detailCellNav: {
      bind(el, binding, vnode) {
        const handler = (event) => {
          const rowAttr = el.getAttribute('data-detail-row');
          const colKey = el.getAttribute('data-detail-col');
          if (rowAttr == null || !colKey) return;
          let vm = vnode.context;
          while (vm && typeof vm.onDetailCellKeydown !== 'function') {
            vm = vm.$parent;
          }
          if (vm && typeof vm.onDetailCellKeydown === 'function') {
            vm.onDetailCellKeydown(event, Number(rowAttr), colKey);
          }
        };
        el.addEventListener('keydown', handler, true);
        el._detailCellNavHandler = handler;
      },
      unbind(el) {
        if (el._detailCellNavHandler) {
          el.removeEventListener('keydown', el._detailCellNavHandler, true);
          delete el._detailCellNavHandler;
        }
      }
    }
  },
  data() {
    return {
      docRefStatusOptions: DOC_REF_STATUS_OPTIONS,
      // 遮罩层
      loading: true,
      DialogComponentShow: false,
      DialogDingdanComponentShow: false,
      supplierValue: "",
      warehouseValue: "",
      departmentValue: "",
      materialValue: "",
      isShow: true,
      // 打印对话框（与入库审核页面初始化一致）
      modalObj: {
        title: '选择打印方式',
        width: '520px',
        component: null,
        form: {
          value: null,
          row: null
        },
        ok: () => {
        },
        cancel: () => {
        },
        show: false
      },
      // 选中数组
      ids: [],
      // 主表跨页勾选缓存（行高亮）
      selectedRowMap: {},
      // 明细表勾选行（行高亮，按行下标）
      detailSelectedRowMap: {},
      // 子表选中数据
      checkedStkIoBillEntry: [],
      // 非单个禁用
      single: true,
      pickerBeginTimeOptions: {
        disabledDate(time) {
          const today = new Date();
          today.setHours(23, 59, 59, 999);
          return time.getTime() > today.getTime();
        },
      },
      pickerEndTimeOptions: {
        disabledDate(time) {
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          return time.getTime() < today.getTime();
        },
      },
      // 非多个禁用
      multiple: true,
      // 显示搜索条件
      showSearch: true,
      mainTableHeight: 400,
      /** 明细表可键盘导航的列顺序：数量 → 批号 → 生产日期 → 有效期 → 备注 */
      detailEditCols: ['qty', 'batchNumber', 'beginTime', 'endTime', 'remark'],
      // 总条数
      total: 0,
      /** 列表全量合计（后端 totalInfo） */
      totalInfo: {
        totalAmt: 0
      },
      // 入库表格数据
      warehouseList: [],
      stkMaterialList: [],
      // 入库明细表格数据
      stkIoBillEntryList: [],
      /** 保存中：防连点并发 PUT 导致明细翻倍 */
      submitLoading: false,
      /** 弹窗内审核中：防重复点击 */
      auditSubmitting: false,
      /** 仅用于触发 el-table 合计行随明细 qty/amt 等变更重新渲染（summary-method 对嵌套变更有时不重算） */
      detailSummaryTick: 0,
      // 扫描条码输入框（与引用配送单同一行，表头区）
      scanBarcodeInput: "",
      // 引用配送单关键字（配送单号/输入码）
      deliveryRefKeyword: "",
      // 弹出层标题
      title: "",
      // 是否显示弹出层
      open: false,
      // 方案 A：首次打开后保持挂载，关闭只用 open/v-show 隐藏
      editDialogMounted: false,
      // 弹窗实例 key：新增单据时原地重挂，避免 open=false 后关死
      editDialogKey: 0,
      //是否显示
      action: true,
      entryChangeLogDialog: {
        visible: false,
        loading: false,
        list: []
      },
      jsonViewer: {
        visible: false,
        title: '',
        content: ''
      },
      deliveryMatchDialog: {
        visible: false,
        loading: false,
        list: []
      },
      // 查询参数
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        billNo: null,
        refBillNo: null,
        supplerId: null,
        billDate: null,
        warehouseId: null,
        departmentId: null,
        billStatus: null,
        userId: null,
        billType: null,
        sortScene: 'apply',
        dateQueryType: 'bill',
        beginDate: this.getStatDate(),
        endDate: this.getEndDate(),
        params: {}
      },
      // 表单参数
      form: {},
      // 表单校验
      rules: {
        supplerId: [
          { required: true, message: "供应商不能为空", trigger: "blur" }
        ],
        warehouseId: [
          { required: true, message: "仓库不能为空", trigger: "blur" }
        ],
        billType: [
          { required: true, message: "入库类型不能为空", trigger: "change" }
        ],
      },
      _lastSidebarNavTick: null
    };
  },
  computed: {
    /** 明细表高度：撑满 table-wrapper，合计贴底盖住卡片底边空白 */
    detailTableHeight() {
      return '100%';
    },
    /** 列表全量总金额（后端合计） */
    listTotalAmtFormatted() {
      const v = this.totalInfo && this.totalInfo.totalAmt != null ? this.totalInfo.totalAmt : 0;
      return this.$options.filters.formatCurrency
        ? this.$options.filters.formatCurrency(v)
        : Number(v || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    },
    /** 当前页金额合计 */
    pageTotalAmtFormatted() {
      const list = this.warehouseList || [];
      const s = list.reduce((acc, row) => acc + Number(row && row.totalAmount != null ? row.totalAmount : 0), 0);
      const v = Number.isFinite(s) ? s : 0;
      return this.$options.filters.formatCurrency
        ? this.$options.filters.formatCurrency(v)
        : v.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    },
    /** 已有入库明细时不允许引用配送单，避免表头与行数据错乱 */
    deliveryRefBlocked() {
      return Array.isArray(this.stkIoBillEntryList) && this.stkIoBillEntryList.length > 0;
    },
    deliveryRefBlockTitle() {
      return this.deliveryRefBlocked ? '已有入库明细时不可引用配送单，请先清空明细' : '';
    },
    /** 查看/已有明细时表头供应商只读展示（支持换行） */
    isHeaderSupplierReadonly() {
      return !this.action || (Array.isArray(this.stkIoBillEntryList) && this.stkIoBillEntryList.length > 0);
    },
    supplierHeaderDisplayName() {
      if (this.form && this.form.supplier && this.form.supplier.name) {
        return this.form.supplier.name;
      }
      if (this.form && this.form.deliveryRefSupplierName) {
        return this.form.deliveryRefSupplierName;
      }
      return '';
    },
    /** 枣强县中医院：到货验收弹窗内可直接审核（其他租户仍走入库审核菜单） */
    isZqTenant() {
      const cid = this.$store.getters.customerId;
      return cid != null && String(cid).trim() === ZQ_TCM_TENANT;
    }
  },
  created() {
    // A2：不在 created 同步拉数，先让查询区/工具栏/表格壳完成首屏绘制
  },
  mounted() {
    window.addEventListener('resize', this.onApplyWindowResize);
    this.scheduleApplyLayoutRefresh();
    // 下一帧再请求列表，保证页面壳先可见（表格本身 v-loading）
    this.$nextTick(() => {
      requestAnimationFrame(() => {
        this.getList(true);
      });
    });
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.onApplyWindowResize);
  },
  watch: {
    open(val) {
      if (val) {
        this.$nextTick(() => {
          const t = this.$refs.stkIoBillEntry;
          if (t && typeof t.doLayout === 'function') {
            t.doLayout();
          }
        });
      }
    },
    showSearch() {
      this.$nextTick(() => this.updateMainTableHeight());
    },
    total() {
      this.$nextTick(() => this.updateMainTableHeight());
    },
    '$store.state.app.sidebarNavTick'(nav) {
      this.handleSidebarNavTick(nav);
    }
  },
  methods: {
    /** 预热异步组件并隐藏挂载，首开只切 v-show */
    prefetchEditDialog() {
      const run = () => {
        import('./components/InWarehouseApplyEditDialog').catch(() => {});
        if (!this.editDialogMounted) {
          this.editDialogMounted = true;
        }
      };
      if (typeof requestIdleCallback === 'function') {
        requestIdleCallback(() => run(), { timeout: 1500 });
      } else {
        setTimeout(run, 300);
      }
    },

    onApplyWindowResize() {
      this.updateMainTableHeight();
    },
    scheduleApplyLayoutRefresh() {
      const run = () => this.updateMainTableHeight();
      this.$nextTick(() => {
        run();
        requestAnimationFrame(() => {
          run();
          [50, 120, 300].forEach((ms) => setTimeout(run, ms));
        });
      });
    },
    /** 按表格卡片剩余高度计算主表高度（对齐耗材档案：预留翻页真实高度，至少 48） */
    updateMainTableHeight() {
      const panel = this.$refs.tablePanel;
      const pagWrap = this.$refs.paginationWrap;
      if (!panel || !panel.getBoundingClientRect) return;
      const panelH = panel.clientHeight || panel.getBoundingClientRect().height;
      if (!panelH) return;
      const pagH = Math.max((pagWrap && (pagWrap.offsetHeight || pagWrap.getBoundingClientRect().height)) || 0, 44);
      const height = Math.max(200, Math.floor(panelH - pagH));
      if (Math.abs(this.mainTableHeight - height) >= 2) {
        this.mainTableHeight = height;
      }
      this.$nextTick(() => {
        const table = this.$refs.applyMainTable;
        if (table && table.doLayout) {
          table.doLayout();
        }
        this.$nextTick(() => {
          this.syncApplyTableSticky();
          requestAnimationFrame(() => this.syncApplyTableSticky());
        });
      });
    },
    syncApplyTableSticky() {
      const table = this.$refs.applyMainTable;
      const root = table && table.$el;
      if (!root) return;
      const bodyWrap = root.querySelector('.el-table__body-wrapper');
      if (!bodyWrap) return;
      const sw = Math.max(0, bodyWrap.offsetWidth - bodyWrap.clientWidth);
      root.style.setProperty('--apply-v-scrollbar', `${sw}px`);
    },
    normalizeRoutePath(path) {
      if (!path) {
        return '';
      }
      const normalized = String(path).replace(/\\/g, '/');
      if (normalized.length > 1 && normalized.endsWith('/')) {
        return normalized.slice(0, -1);
      }
      return normalized;
    },
    isCurrentPagePath(navPath) {
      return this.normalizeRoutePath(navPath) === this.normalizeRoutePath(this.$route.path);
    },
    handleSidebarNavTick(nav) {
      if (!nav || !this.isCurrentPagePath(nav.path)) {
        return;
      }
      if (nav.tick === this._lastSidebarNavTick) {
        return;
      }
      this._lastSidebarNavTick = nav.tick;
      this.resetPageFromSidebar();
    },
    resetPageFromSidebar() {
      this.DialogComponentShow = false;
      this.DialogDingdanComponentShow = false;
      this.modalObj.show = false;
      this.entryChangeLogDialog.visible = false;
      this.jsonViewer.visible = false;
      this.deliveryMatchDialog.visible = false;
      this.open = false;
      this.action = true;
      this.reset();
      this.queryParams.pageNum = 1;
      this.getList(true);
    },
    detailDatePlaceholder(value, label) {
      return this.hasDetailDateValue(value) ? '' : label;
    },
    hasDetailDateValue(value) {
      return value != null && String(value).trim() !== '';
    },
    isDetailCellDisabled(row, colKey) {
      if (!this.action) return true;
      return colKey === 'endTime' && row && row._longTerm;
    },
    onDetailCellKeydown(event, rowIndex, colKey) {
      const key = event.key;
      const navKeys = ['PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'End', 'Home', 'ArrowRight', 'ArrowLeft'];
      if (!navKeys.includes(key)) return;

      const input = event.target;
      const isDateCol = colKey === 'beginTime' || colKey === 'endTime';
      const isTextInput = input && input.tagName === 'INPUT' && input.type === 'text';

      const navigate = (rowDelta, colDelta) => {
        event.preventDefault();
        event.stopPropagation();
        if (typeof event.stopImmediatePropagation === 'function') {
          event.stopImmediatePropagation();
        }
        if (isDateCol) {
          this.closeDetailDatePicker(input, false);
        }
        this.moveDetailCellFocus(rowIndex, colKey, rowDelta, colDelta);
      };

      if (key === 'PageDown' || key === 'ArrowDown') {
        navigate(1, 0);
        return;
      }
      if (key === 'PageUp' || key === 'ArrowUp') {
        navigate(-1, 0);
        return;
      }
      if (key === 'End') {
        navigate(0, 1);
        return;
      }
      if (key === 'Home') {
        navigate(0, -1);
        return;
      }
      if (key === 'ArrowRight') {
        if (isTextInput && input.selectionStart < String(input.value || '').length) {
          return;
        }
        navigate(0, 1);
        return;
      }
      if (key === 'ArrowLeft') {
        if (isTextInput && input.selectionStart > 0) {
          return;
        }
        navigate(0, -1);
      }
    },
    closeDetailDatePicker(inputEl, keepFocus = false) {
      if (!inputEl) return;
      let node = inputEl.parentElement;
      while (node) {
        const vm = node.__vue__;
        if (vm && vm.pickerVisible === true) {
          vm.pickerVisible = false;
          break;
        }
        node = node.parentElement;
      }
      if (!keepFocus && typeof inputEl.blur === 'function') {
        inputEl.blur();
      }
    },
    moveDetailCellFocus(rowIndex, colKey, rowDelta, colDelta) {
      const cols = this.detailEditCols;
      let r = rowIndex;
      let c = cols.indexOf(colKey);
      if (c < 0) return;

      const rows = this.stkIoBillEntryList || [];
      const totalRows = rows.length;
      if (totalRows === 0) return;

      const colStep = colDelta > 0 ? 1 : colDelta < 0 ? -1 : 0;
      const rowStep = rowDelta > 0 ? 1 : rowDelta < 0 ? -1 : 0;
      const maxTry = cols.length * totalRows + 2;

      for (let n = 0; n < maxTry; n++) {
        if (rowStep) r += rowStep;
        if (colStep) c += colStep;

        if (c >= cols.length) {
          c = 0;
          r += 1;
        } else if (c < 0) {
          c = cols.length - 1;
          r -= 1;
        }

        if (r < 0 || r >= totalRows) return;

        const nextCol = cols[c];
        if (!this.isDetailCellDisabled(rows[r], nextCol)) {
          this.focusDetailCell(r, nextCol);
          return;
        }
      }
    },
    /** 弹窗明细表 ref 在子组件；父页重渲后 $refs 可能丢失，需回退查找 */
    resolveDetailTable() {
      let table = this.$refs.stkIoBillEntry;
      if (table && table.$el) return table;
      const kids = this.$children || [];
      for (let i = 0; i < kids.length; i++) {
        const ref = kids[i] && kids[i].$refs && kids[i].$refs.stkIoBillEntry;
        if (ref && ref.$el) return ref;
      }
      return null;
    },
    findDetailCellWrap(rowIndex, colKey) {
      const selector = `[data-detail-row="${rowIndex}"][data-detail-col="${colKey}"]`;
      const table = this.resolveDetailTable();
      if (table && table.$el) {
        const wrap = table.$el.querySelector(selector);
        if (wrap) return wrap;
      }
      const root = this.$el;
      if (!root || typeof root.querySelector !== 'function') return null;
      return root.querySelector(`.local-modal-content ${selector}`) || root.querySelector(selector);
    },
    focusDetailCell(rowIndex, colKey) {
      this.$nextTick(() => {
        const wrap = this.findDetailCellWrap(rowIndex, colKey);
        if (!wrap) return;
        const input = wrap.querySelector('input.el-input__inner, input:not([type="checkbox"])');
        if (!input || input.disabled) return;
        const isDateCol = colKey === 'beginTime' || colKey === 'endTime';
        // 日期列 Element 可能带 readonly，仍允许键盘跳转聚焦
        if (input.readOnly && !isDateCol) return;
        if (typeof wrap.scrollIntoView === 'function') {
          wrap.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        }
        input.focus();
        if (isDateCol) {
          this.$nextTick(() => this.closeDetailDatePicker(input, true));
        } else if (input.type === 'text' && typeof input.select === 'function') {
          input.select();
        }
      });
    },
    /** 包装合计：依赖 detailSummaryTick，确保改数量/金额/增删行后表尾数字会更新 */
    getSummariesWithRefresh(param) {
      void this.detailSummaryTick;
      return this.getSummaries(param);
    },
    refreshDetailSummary() {
      this.detailSummaryTick++;
      this.$nextTick(() => {
        const t = this.$refs.stkIoBillEntry;
        if (t && typeof t.doLayout === 'function') {
          t.doLayout();
        }
      });
    },
    getSummaries(param) {
      const { columns, data } = param;
      const sums = columns.map(() => '');
      let summaryLabelPlaced = false;
      columns.forEach((column, index) => {
        if (column.type === 'selection') {
          sums[index] = '';
          return;
        }
        const prop = column.property;
        if (!summaryLabelPlaced && (prop === 'index' || column.label === '序号')) {
          // 合计汉字黑色，数量/金额数字与表头必填标签同色 #f56c6c
          sums[index] = this.$createElement('span', {
            class: 'apply-summary-label',
            style: { color: '#303133', fontWeight: '600' }
          }, '合计');
          summaryLabelPlaced = true;
          return;
        }
        if (!prop) {
          return;
        }
        if (prop === 'qty') {
          const values = data.map(row => {
            const v = row[prop];
            if (v === '' || v == null) return NaN;
            return Number(v);
          });
          if (!values.every(v => isNaN(v))) {
            const total = values.reduce((a, b) => a + (isNaN(b) ? 0 : b), 0);
            sums[index] = this.formatQty(total);
          }
          return;
        }
        // 价格列不合计，仅数量 + 金额
        if (prop === 'amt') {
          const values = data.map(row => Number(row[prop]));
          if (!values.every(v => isNaN(v))) {
            const total = values.reduce((a, b) => a + (isNaN(b) ? 0 : b), 0);
            sums[index] = this.formatAmount(total);
            this.form.totalAmount = this.toMoneyStorage(total);
          }
        }
      });
      return sums;
    },
    getTotalSummaries(param) {
      const { columns, data } = param;
      const sums = [];
      columns.forEach((column, index) => {
        if (index === 0) {
          sums[index] = '合计';
          return;
        }
        const values = data.map(item => Number(item[column.property]));
        if(index === 4){
          if (!values.every(value => isNaN(value))) {
            sums[index] = values.reduce((prev, curr) => {
              const value = Number(curr);
              if (!isNaN(value)) {
                return prev + curr;
              } else {
                return prev;
              }
            }, 0);
            sums[index] = this.formatAmount(sums[index]);
          }
        }
      });
      return sums;
    },
    /** 嵌套字段排序：按 path 如 'warehouse.name' 取值后比较 */
    sortByNested(a, b, path) {
      const getVal = (obj) => {
        if (!obj) return '';
        const keys = path.split('.');
        let v = obj;
        for (const k of keys) {
          v = v && v[k];
        }
        return v != null ? String(v) : '';
      };
      const va = getVal(a);
      const vb = getVal(b);
      if (va < vb) return -1;
      if (va > vb) return 1;
      return 0;
    },
    resolveChangeLogBillType() {
      return 'STK_IO_BILL_101';
    },
    jsonPreview(value) {
      if (!value) return '-';
      const s = String(value);
      return s.length > 80 ? s.slice(0, 80) + '...' : s;
    },
    prettyJson(value) {
      if (!value) return '';
      try {
        return JSON.stringify(JSON.parse(value), null, 2);
      } catch (e) {
        return String(value);
      }
    },
    showJsonDetail(title, value) {
      this.jsonViewer.title = title;
      this.jsonViewer.content = this.prettyJson(value);
      this.jsonViewer.visible = true;
    },
    handleShowEntryChangeLog(row) {
      const billId = row && row.id ? row.id : this.form.id;
      if (!billId) {
        this.$message.warning('请先保存单据后再查看变更记录');
        return;
      }
      this.entryChangeLogDialog.visible = true;
      this.entryChangeLogDialog.loading = true;
      listEntryChangeLog(this.resolveChangeLogBillType(), billId).then(res => {
        this.entryChangeLogDialog.list = (res && res.data) ? res.data : [];
      }).finally(() => {
        this.entryChangeLogDialog.loading = false;
      });
    },
    /** 查询入库列表；弹窗打开时默认不刷新（顶部标签切回保留当前编辑） */
    getList(allowWhenDialog) {
      if (this.open && !allowWhenDialog) {
        return;
      }
      this.loading = true;
      this.queryParams.billType = "101";
      // 如果 billStatus 为空字符串，转换为 null，确保查询所有状态
      if (this.queryParams.billStatus === '') {
        this.queryParams.billStatus = null;
      }
      // 处理截止日期，确保包含当天的所有数据（23:59:59）
      const queryParams = {
        ...this.queryParams
      };
      if (queryParams.endDate && queryParams.endDate.length === 10) {
        // 如果 endDate 只有日期部分（yyyy-MM-dd），添加时间部分为 23:59:59
        queryParams.endDate = queryParams.endDate + ' 23:59:59';
      }
      // 与入库审核页面保持一致的查询逻辑
      listWarehouse(queryParams).then(response => {
        this.warehouseList = response.rows || [];
        this.total = response.total || 0;
        const ti = response.totalInfo || {};
        const raw = ti.totalAmt != null ? ti.totalAmt : (ti.totalRkAmt != null ? ti.totalRkAmt : 0);
        const amt = Number(raw);
        this.totalInfo = { totalAmt: Number.isFinite(amt) ? amt : 0 };
        this.loading = false;
        this.$nextTick(() => {
          this.updateMainTableHeight();
          this.restoreMainPageSelection();
        });
      }).catch(error => {
        console.error('查询入库列表失败:', error);
        this.loading = false;
        this.$nextTick(() => this.updateMainTableHeight());
      });
    },
    checkMaterialBtn() {
      if(!this.form.warehouseId) {
        this.$message({ message: '请先选择仓库', type: 'warning' })
        return
      }
      if(!this.form.supplerId) {
        this.$message({ message: '请先选择供应商', type: 'warning' })
        return
      }

      //打开"弹窗组件"
      this.DialogComponentShow = true
      this.supplierValue = this.form.supplerId;
    },
    closeDialog() {
      //关闭“弹窗组件”
      this.DialogComponentShow = false
    },
    selectData(val) {
      //监听"弹窗组件"返回的数据
      this.selectRow = val;
      this.selectRow.forEach((item, index) => {

        let obj = {};

        // 从item中提取material对象，如果item本身是material，则直接使用
        const material = item.material || item;

        obj.materialId = material.id || item.id;
        obj.qty = "";
        // 设置价格：优先使用item.unitPrice，然后是item.price，最后是material.price
        obj.unitPrice = item.unitPrice || item.price || material.price || 0;
        obj.amt = "";
        obj.batchNo = "";
        obj.batchNumber = item.batchNumber || "";
        obj.beginTime = item.beginTime || "";
        obj.endTime = item.endTime || "";
        obj.mainBarcode = item.mainBarcode || "";
        obj.subBarcode = item.subBarcode || "";
        obj.barcodeInput = "";
        obj.remark = item.remark || "";
        // 确保material对象包含所有必要的关联数据
        obj.material = material;

        this.initRowLongTermFlag(obj);
        this.stkIoBillEntryList.push(obj);
      });
      this.refreshDetailSummary();
    },
    getStatDate(){
      // 获取前5天日期
      let myDate = new Date();
      myDate.setDate(myDate.getDate() - 5); // 前5天
      let year = myDate.getFullYear();
      let month = myDate.getMonth() + 1;
      month = month < 10 ? "0" + month : month;
      let day = myDate.getDate();
      day = day < 10 ? "0" + day : day;
      let statDate = year.toString() + "-" + month + "-" + day + " 00:00:00";
      return statDate;
    },
    getEndDate(){
      // 获取当前日期
      let myDate = new Date();
      let year = myDate.getFullYear();
      let month = myDate.getMonth() + 1;
      month = month < 10 ? "0" + month : month;
      let day = myDate.getDate();
      day = day < 10 ? "0" + day : day;
      let endDate = year.toString() + "-" + month + "-" + day + " 23:59:59";
      return endDate;
    },
    //当天日期
    getBillDate(){
      let now = new Date();
      let year = now.getFullYear();
      let month = now.getMonth() + 1;
      let day = now.getDate();
      return year + "-" + month + "-" + day;
    },
    /** 打开编辑弹窗：先保证挂载，再用 open 显示（方案 A） */
    showEditDialog() {
      if (!this.editDialogMounted) {
        this.editDialogMounted = true;
        this.$nextTick(() => {
          requestAnimationFrame(() => {
            this.open = true;
          });
        });
        return;
      }
      this.open = true;
    },
    // 取消按钮：v-show 瞬时隐藏，再异步清空表单（不销毁弹窗实例）
    cancel() {
      this.open = false;
      this.$nextTick(() => {
        requestAnimationFrame(() => {
          this.reset();
        });
      });
    },
    // 表单重置
    reset() {
      this.form = {
        id: null,
        billNo: null,
        refBillNo: null,
        supplerId: null,
        billDate: null,
        warehouseId: null,
        departmentId: null,
        billStatus: null,
        userId: null,
        billType: null,
        delFlag: null,
        createBy: null,
        createTime: null,
        updateBy: null,
        updateTime: null,
        delPerson: null,
        telephone: null,
        totalAmount: null,
        invoiceAmount: null,
        invoiceTime: null,
        proPerson: null,
        remark: null,
        auditBy: null,
        createrName:null,
        auditPersonName:null,
        auditDate:null,
        deliveryRefWarehouseId: null,
        deliveryRefWarehouseName: null,
        deliveryRefSupplierId: null,
        deliveryRefSupplierName: null,
        deliveryRefDeptId: null,
        deliveryRefDeptName: null
      };
      this.deliveryRefKeyword = "";
      this.stkIoBillEntryList = [];
      this.detailSelectedRowMap = {};
      this.resetForm("form");
    },
    //数量改变事件
    qtyChange(row){
      if (!this.action) return;
      let totalAmt = 0;
      if(row.qty && row.unitPrice){
        totalAmt = Number(row.qty) * Number(row.unitPrice);
      }else{
        totalAmt = 0;
      }
      row.amt = this.toMoneyStorage(totalAmt);
      this.refreshDetailSummary();
    },
    //价格改变事件
    priceChange(row){
      let totalAmt = 0;
      if(row.qty && row.unitPrice){
        totalAmt = Number(row.qty) * Number(row.unitPrice);
      }else{
        totalAmt = 0;
      }
      row.amt = this.toMoneyStorage(totalAmt);
      this.refreshDetailSummary();
    },
    /** 初始化/同步明细行的「长期」勾选状态：endTime 为 2099-01-01 时视为长期 */
    initRowLongTermFlag(row) {
      if (!row) return;
      const et = row.endTime != null ? String(row.endTime).trim() : "";
      this.$set(row, "_longTerm", et.startsWith("2099-01-01"));
    },
    /** 明细日期：紧凑/中文/斜杠等输入规范为 yyyy-MM-dd，识别不出则清空 */
    applyDetailDateField(row, field, rawValue) {
      if (!row || !field) return row ? row[field] : '';
      const s = String(rawValue == null ? '' : rawValue).trim();
      if (!s) {
        this.$set(row, field, '');
        this.$set(row, field === 'beginTime' ? '_inboundDateInvalidBegin' : '_inboundDateInvalidEnd', false);
        return '';
      }
      const normalized = normalizeCompactDateInput(s, true);
      this.$set(row, field, normalized);
      this.$set(row, field === 'beginTime' ? '_inboundDateInvalidBegin' : '_inboundDateInvalidEnd', false);
      return normalized;
    },
    onDetailDateBlur(row, field, e) {
      if (!this.action || !row || (row._longTerm && field === 'endTime')) return;
      const raw = readDatePickerInputValue(e, row[field]);
      this.applyDetailDateField(row, field, raw);
      if (field === 'endTime') {
        this.onEndTimeManualChange(row);
      }
    },
    onDetailEndTimeChange(row, value) {
      if (!this.action || !row || row._longTerm) return;
      this.applyDetailDateField(row, 'endTime', value);
      this.onEndTimeManualChange(row);
    },
    onDetailBeginTimeChange(row, value) {
      if (!this.action || !row) return;
      this.applyDetailDateField(row, 'beginTime', value);
    },
    /** 切换「长期」勾选：勾选→写入 2099-01-01；取消且当前是 2099-01-01→清空 */
    onLongTermChange(row) {
      if (!this.action || !row) return;
      if (row._longTerm) {
        row.endTime = "2099-01-01";
      } else if (String(row.endTime || "").trim().startsWith("2099-01-01")) {
        row.endTime = "";
      }
    },
    /** 手动选择有效期：与「长期」勾选状态保持一致 */
    onEndTimeManualChange(row) {
      if (!row) return;
      const et = String(row.endTime || "").trim();
      row._longTerm = et.startsWith("2099-01-01");
    },
    // 引用配送单：输入配送单号或输入码后查询接口，并生成入库明细
    async handleRefDeliverySubmit() {
      if (this.deliveryRefBlocked) {
        this.$message.warning('入库单已存在明细时不能引用配送单，请先清空明细');
        return;
      }
      const keyword = (this.deliveryRefKeyword || '').trim();
      if (!keyword) {
        this.$message.warning('请输入配送单号或配送单输入码');
        return;
      }
      queryZsDelivery({ keyword }).then(async response => {
        const list = (response && response.data) ? response.data : [];
        if (!Array.isArray(list) || list.length === 0) {
          this.$message.warning('未查询到匹配的配送单，请核对单号/输入码');
          return;
        }
        const exact = list.find(item => item && item.deliveryNo === keyword);
        if (exact) {
          await this.handlePickDelivery(exact);
          return;
        }
        if (list.length === 1) {
          await this.handlePickDelivery(list[0]);
          return;
        }
        this.deliveryMatchDialog.list = list;
        this.deliveryMatchDialog.visible = true;
        this.$message.info(`匹配到 ${list.length} 条配送单，请选择一条引用`);
      }).catch(() => {
        this.$message.error('查询配送单失败，请稍后重试');
      });
    },
    async handlePickDelivery(row) {
      if (this.deliveryRefBlocked) {
        this.$message.warning('入库单已存在明细时不能引用配送单，请先清空明细');
        return;
      }
      const deliveryNo = row && row.deliveryNo ? String(row.deliveryNo).trim() : '';
      if (!deliveryNo) {
        this.$message.warning('配送单号为空，无法引用');
        return;
      }
      this.deliveryMatchDialog.loading = true;
      this.form.refBillNo = deliveryNo;
      try {
        const loaded = await this.loadDeliveryEntries(deliveryNo);
        if (loaded) {
          this.deliveryMatchDialog.visible = false;
          this.$message.success('引用配送单成功，已生成入库明细');
        }
      } finally {
        this.deliveryMatchDialog.loading = false;
      }
    },
    handleDeliveryRowDblClick(row) {
      this.handlePickDelivery(row);
    },
    // 依据配送单号由后端生成入库明细
    async loadDeliveryEntries(deliveryNo) {
      let response;
      try {
        response = await createRkEntriesByDeliveryNo({ deliveryNo });
      } catch (e) {
        this.$message.error('引用配送单失败，请稍后重试');
        return false;
      }
      const data = response && response.data ? response.data : {};
      const entryList = data.stkIoBillEntryList || [];
      if (!entryList.length) {
        this.$message.warning('配送单无可生成的入库明细');
        return false;
      }
      entryList.forEach(r => this.initRowLongTermFlag(r));
      this.stkIoBillEntryList = entryList;
      this.form.refBillNo = data.refBillNo || deliveryNo;
      // 配送单表头强制覆盖已选值（无则清空，避免与配送单不一致）
      this.form.supplerId = (data.supplerId != null && data.supplerId !== '') ? data.supplerId : null;
      this.form.warehouseId = (data.warehouseId != null && data.warehouseId !== '') ? data.warehouseId : null;
      this.form.departmentId = (data.departmentId != null && data.departmentId !== '') ? data.departmentId : null;
      this.form.deliveryRefWarehouseId = data.deliveryRefWarehouseId || null;
      this.form.deliveryRefWarehouseName = data.deliveryRefWarehouseName || null;
      this.form.deliveryRefSupplierId = data.deliveryRefSupplierId || null;
      this.form.deliveryRefSupplierName = data.deliveryRefSupplierName || null;
      this.form.deliveryRefDeptId = data.deliveryRefDeptId || null;
      this.form.deliveryRefDeptName = data.deliveryRefDeptName || null;
      this.$nextTick(() => this.refreshDetailSummary());
      if (data.remark) {
        this.$message.warning(data.remark);
      }
      return true;
    },
    /** 搜索按钮操作 */
    handleQuery() {
      this.queryParams.pageNum = 1;
      this.getList();
          this.prefetchEditDialog();
    },
    /** 重置按钮操作 */
    resetQuery() {
      this.resetForm("queryForm");
      this.queryParams.dateQueryType = 'bill';
      this.queryParams.beginDate = this.getStatDate();
      this.queryParams.endDate = this.getEndDate();
      this.queryParams.params = this.queryParams.params || {};
      this.queryParams.params.docRefStatus = null;
      this.handleQuery();
    },
    getApplyMainRowKey(row) {
      return row && row.id != null ? String(row.id) : '';
    },
    /** 主表行 class：序号 + 勾选高亮 */
    applyMainRowClassName({ row, rowIndex }) {
      this.warehouseListIndex({ row, rowIndex });
      const key = this.getApplyMainRowKey(row);
      if (key && this.selectedRowMap && this.selectedRowMap[key]) {
        return 'apply-row-selected';
      }
      return '';
    },
    restoreMainPageSelection() {
      const table = this.$refs.applyMainTable;
      if (!table || !this.warehouseList || !this.warehouseList.length) {
        return;
      }
      const keys = this.selectedRowMap || {};
      if (!Object.keys(keys).length) {
        return;
      }
      this.warehouseList.forEach((row) => {
        const key = this.getApplyMainRowKey(row);
        if (key && keys[key]) {
          table.toggleRowSelection(row, true);
        }
      });
    },
    /** 明细表行 class：序号 + 勾选高亮 */
    applyDetailRowClassName({ row, rowIndex }) {
      this.rowStkIoBillEntryIndex({ row, rowIndex });
      if (this.detailSelectedRowMap && this.detailSelectedRowMap[rowIndex]) {
        return 'apply-row-selected';
      }
      return '';
    },
    // 多选框选中数据（跨页缓存）
    handleSelectionChange(selection) {
      const pageKeys = (this.warehouseList || [])
        .map((row) => this.getApplyMainRowKey(row))
        .filter(Boolean);
      pageKeys.forEach((key) => {
        if (this.selectedRowMap[key]) {
          this.$delete(this.selectedRowMap, key);
        }
      });
      (selection || []).forEach((row) => {
        const key = this.getApplyMainRowKey(row);
        if (key) {
          this.$set(this.selectedRowMap, key, row);
        }
      });
      const ids = Object.keys(this.selectedRowMap || {}).map((key) => {
        const n = Number(key);
        return Number.isNaN(n) ? key : n;
      });
      this.ids = ids;
      this.single = ids.length !== 1;
      this.multiple = !ids.length;
    },
    /** 双击行切换勾选（操作列除外） */
    handleMainRowDblclick(row, column) {
      if (!row) return;
      if (column && (column.type === 'selection' || column.label === '操作' || column.property === 'billNo')) {
        return;
      }
      const table = this.$refs.applyMainTable;
      if (!table) return;
      const key = this.getApplyMainRowKey(row);
      const selected = !!(key && this.selectedRowMap && this.selectedRowMap[key]);
      table.toggleRowSelection(row, !selected);
    },
    /** 明细表双击切换勾选（勾选列除外） */
    handleDetailRowDblclick(row, column) {
      if (!row) return;
      if (column && column.type === 'selection') {
        return;
      }
      const table = this.$refs.stkIoBillEntry;
      if (!table) return;
      const idx = (this.stkIoBillEntryList || []).indexOf(row);
      const selected = idx >= 0 && !!(this.detailSelectedRowMap && this.detailSelectedRowMap[idx]);
      table.toggleRowSelection(row, !selected);
    },
    /** 查看按钮操作 */
    handleView(row){
      const id = row.id
      getInWarehouse(id).then(response => {
        const data = response.data;
        console.log('入库单详情数据:', data);
        console.log('明细列表原始数据:', data.stkIoBillEntryList);
        console.log('明细列表长度:', data.stkIoBillEntryList ? data.stkIoBillEntryList.length : 0);

        this.form = data;

        // 确保明细数据正确设置，包括 material 对象
        const entryList = (data.stkIoBillEntryList || []).map((item, index) => {
          console.log(`明细项 ${index}:`, item);
          console.log(`明细项 ${index} material 对象:`, item.material);
          // 确保 material 对象存在，如果不存在则尝试从其他字段构建
          if (!item.material && item.materialId) {
            // 如果 material 对象不存在，但 materialId 存在，保留原始数据
            // 后端应该已经加载了 material 对象，这里只是做保险处理
            console.warn(`明细项 ${index} 缺少 material 对象, materialId:`, item.materialId);
          }
          return item;
        });

        // 使用 Vue.set 确保响应式更新
        this.$set(this, 'stkIoBillEntryList', entryList);
        console.log('处理后的明细列表:', this.stkIoBillEntryList);
        console.log('处理后的明细列表长度:', this.stkIoBillEntryList.length);

        this.showEditDialog();
        this.action = false;
        this.form.billStatus = '2';
        this.form.billType = '101';
        this.title = "查看入库";

        // 强制更新视图
        this.$nextTick(() => {
          console.log('视图更新后的明细列表:', this.stkIoBillEntryList);
          this.refreshDetailSummary();
        });
      }).catch(error => {
        console.error('获取入库单详情失败:', error);
        this.$modal.msgError('获取入库单详情失败');
      });
    },
    /** 打印对话框关闭处理 */
    handlePrintDialogClose() {
      this.modalObj.show = false
      // 重置 modalObj
      this.modalObj = {
        show: false,
        title: '',
        width: '',
        component: '',
        form: {},
        ok: () => {},
        cancel: () => {}
      }
    },
    /** 打印按钮操作 */
    handlePrint(row, print){
      // 与到货验收 audit 页一致：跳独立打印页（不再隐藏组件里直接 window.print）
      if (print === true) {
        if (!row || row.id == null) {
          this.$modal.msgWarning('缺少单据信息，无法打印')
          return
        }
        this.open = false
        this.$router.push({
          path: '/print/inbound',
          query: {
            id: String(row.id),
            from: encodeURIComponent(this.$route.fullPath)
          }
        })
        return
      }
      // 否则显示选择打印方式的对话框
      this.modalObj = {
        show: true,
        title: '选择打印方式',
        width: '520px',
        component: 'print-type',
        form: {
          value: 1,
          row
        },
        ok: () => {
          this.modalObj.show = false
          if (this.modalObj.form.value === 1) {
            this.doPrintOut(row, false)
          } else {
            this.windowPrintOut(row, print)
          }
        },
        cancel: () => {
          this.modalObj.show = false
        }
      }
    },
    windowPrintOut(row, print) {
      this.getInWarehouseDetail(row).then(res => {
        if (print) {
          if (!row || row.id == null) {
            this.$modal.msgWarning('缺少单据信息，无法打印')
            return
          }
          this.$router.push({
            path: '/print/inbound',
            query: {
              id: String(row.id),
              from: encodeURIComponent(this.$route.fullPath)
            }
          })
          return
        }
        this.$nextTick(() => {
          this.modalObj = {
            show: true,
            title: '浏览器打印预览',
            width: '800px',
            component: 'window-print-preview',
            form: {
              value: 1,
              row: res,
              print
            },
            ok: () => {
              this.modalObj.show = false
            },
            cancel: () => {
              this.modalObj.show = false
            }
          }
        })
      })
    },
    doPrintOut(row, print) {
      this.getInWarehouseDetail(row).then(result => {
        if (print) {
          this.$lodop.print(STOCK_IN_TEMPLATE, [result])
        } else {
          this.$lodop.preview(STOCK_IN_TEMPLATE, [result])
        }
      })
    },
    //组装打印信息
    getInWarehouseDetail(row) {
      return getInWarehouse(row.id).then(response => {
        return buildInboundPrintRowFromDetail(row, response.data)
      })
    },
    /** 新增按钮操作 */
    handleAdd() {
      this.reset();
      this.showEditDialog();
      this.form.billStatus = '1';
      this.form.billType = '101';
      //操作人
      var userName = this.$store.state.user.name;
      var userId = this.$store.state.user.userId;
      this.form.createBy = userId;
      this.form.createrName = userName;
      // 默认仓库/科室：取用户管理中维护的默认值
      const defaultWarehouseId = this.$store.getters.defaultWarehouseId || this.$store.state.user.defaultWarehouseId;
      const defaultDepartmentId = this.$store.getters.defaultDepartmentId || this.$store.state.user.defaultDepartmentId;
      if (defaultWarehouseId != null && defaultWarehouseId !== '') {
        this.form.warehouseId = defaultWarehouseId;
      }
      if (defaultDepartmentId != null && defaultDepartmentId !== '') {
        this.form.departmentId = defaultDepartmentId;
      }
      // 制单日期由后端自动设置为保存时间，无需前端设置
      this.title = "添加入库";
      this.action = true;
    },
    /** 修改按钮操作 */
    handleUpdate(row) {
      this.reset();
      const id = row.id || this.ids
      getInWarehouse(id).then(response => {
        this.form = response.data;
        this.form.billStatus = '1';
        this.form.billType = '101';
        const entries = response.data.stkIoBillEntryList || [];
        entries.forEach(r => this.initRowLongTermFlag(r));
        this.stkIoBillEntryList = entries;
        this.showEditDialog();
        this.title = "修改入库";
        this.action = true;
        this.$nextTick(() => this.refreshDetailSummary());
      });
    },
    /** 提交按钮 */
    submitForm() {
      if (this.submitLoading) {
        return;
      }
      this.$refs["form"].validate(valid => {
        if (!valid) {
          return;
        }
        this.doSubmitForm();
      });
    },
    reloadInboundEntriesAfterSave(billId) {
      if (billId == null) {
        return Promise.resolve();
      }
      return getInWarehouse(billId).then(detailRes => {
        const detail = (detailRes && detailRes.data) ? detailRes.data : detailRes;
        if (!detail) {
          return;
        }
        if (detail.billNo) {
          this.form.billNo = detail.billNo;
        }
        if (detail.supplerId != null && detail.supplerId !== '') {
          this.form.supplerId = detail.supplerId;
        }
        if (detail.supplier) {
          this.$set(this.form, 'supplier', detail.supplier);
        }
        const entryList = (detail.stkIoBillEntryList || []).map((item) => {
          this.initRowLongTermFlag(item);
          return item;
        });
        this.$set(this, 'stkIoBillEntryList', entryList);
      }).catch(() => {});
    },
    doSubmitForm() {
          // 检查明细列表是否为空
          if (!this.stkIoBillEntryList || this.stkIoBillEntryList.length === 0) {
            this.$modal.msgError("请添加明细！");
            return;
          }

          // 日期非法优先标红并提示（勿放在数量校验之后，否则红字打不上）
          if (!assertInboundBillEntryDatesValid(this.stkIoBillEntryList, this)) {
            return;
          }

          // 新增数量非空校验
          const hasEmptyQty = this.stkIoBillEntryList.some(item =>
            !item.qty || String(item.qty).trim() === ''
          );

          if (hasEmptyQty) {
            this.$modal.msgError("入库明细数量不能为空");
            return;
          }

          const submitAfterWarehouseCheck = () => {
          if (this.submitLoading) {
            return;
          }
          if (!this.form.createBy && this.$store.state.user && this.$store.state.user.userId) {
            this.form.createBy = this.$store.state.user.userId;
          }

          this.form.stkIoBillEntryList = this.stkIoBillEntryList;
          var totalAmt = 0;
          this.stkIoBillEntryList.forEach(item => {
            if(item.amt){
              totalAmt += parseFloat(item.amt);
            }
          });
          this.form.totalAmount = this.toMoneyStorage(totalAmt);
          // 连续制单（弹窗内新增单据）后 form 可能丢 billStatus/billType，保存前补齐
          if (this.form.id == null) {
            if (this.form.billStatus == null || this.form.billStatus === '') {
              this.$set(this.form, 'billStatus', '1');
            }
            if (this.form.billType == null || this.form.billType === '') {
              this.$set(this.form, 'billType', '101');
            }
          }
          this.submitLoading = true;
          if (this.form.id != null) {
            updateWarehouse(this.form).then(() => {
              this.$modal.msgSuccess("修改成功");
              // 修改成功也必须回填明细 id，避免连点/再保存时无 id 行被反复 insert
              return this.reloadInboundEntriesAfterSave(this.form.id);
            }).then(() => {
              this.queryParams.billStatus = null;
              this.getList();
              this.$nextTick(() => this.refreshDetailSummary());
            }).finally(() => {
              this.submitLoading = false;
            });
          } else {
            addWarehouse(this.form).then(response => {
              this.$modal.msgSuccess("新增成功");
              // 用后端返回的 id、billNo 更新当前 form，使单据号展示且下次保存走修改逻辑（request 拦截器已返回 res.data，故实体在 response.data）
              const resData = response && response.data;
              if (resData && (resData.id != null || resData.billNo != null)) {
                this.form.id = resData.id;
                this.form.billNo = resData.billNo;
              }
              // 必须回填明细 id：否则再次保存时明细无 id，增量 sync 会软删旧行再插新行，易造成同单号明细翻倍
              return this.reloadInboundEntriesAfterSave(this.form.id);
            }).then(() => {
              this.queryParams.billStatus = null;
              this.getList();
              this.$nextTick(() => this.refreshDetailSummary());
            }).finally(() => {
              this.submitLoading = false;
            });
          }
          };

          const runInboundFieldValidate = (requireOpts) => {
            if (!assertInboundBillEntriesHaveBatchAndExpiry(this.stkIoBillEntryList, this, '保存', requireOpts)) {
              return false;
            }
            if (!assertInboundBillEntriesUniqueBatchExpiry(this.stkIoBillEntryList, this)) {
              return false;
            }
            if (!assertInboundBillEntryDatesValid(this.stkIoBillEntryList, this)) {
              return false;
            }
            return true;
          };

          const loadRequireOpts = () => {
            if (!this.form.warehouseId) {
              return Promise.resolve(resolveInboundRequireOptsFromWarehouse(null));
            }
            return getWarehouse(this.form.warehouseId).then((res) => {
              return resolveInboundRequireOptsFromWarehouse(res && res.data);
            }).catch(() => resolveInboundRequireOptsFromWarehouse(null));
          };

          assertWarehouseInboundEnabled(this.form.warehouseId, this).then((ok) => {
            if (!ok) {
              return;
            }
            loadRequireOpts().then((requireOpts) => {
              if (!runInboundFieldValidate(requireOpts)) {
                return;
              }
              confirmInboundNearExpiryWarn(
                this,
                this.stkIoBillEntryList,
                requireOpts && requireOpts.inboundExpiryWarnDays
              ).then((cont) => {
                if (cont) {
                  submitAfterWarehouseCheck();
                }
              });
            });
          });
    },
    /** 弹窗内审核当前入库单（逻辑与入库审核页一致） */
    handleModalAudit() {
      if (this.submitLoading || this.auditSubmitting) {
        return;
      }
      const id = this.form.id;
      if (!id) {
        this.$modal.msgWarning('请先保存后再审核');
        return;
      }
      if (String(this.form.billStatus) === '2') {
        this.$modal.msgWarning('该单据已审核，不能再次审核');
        return;
      }
      const auditBy = this.$store.state.user.userId;
      const loadRequireOpts = () => {
        if (!this.form.warehouseId) {
          return Promise.resolve(resolveInboundRequireOptsFromWarehouse(null));
        }
        return getWarehouse(this.form.warehouseId).then((res) => {
          return resolveInboundRequireOptsFromWarehouse(res && res.data);
        }).catch(() => resolveInboundRequireOptsFromWarehouse(null));
      };
      loadRequireOpts().then((requireOpts) => {
        if (!assertInboundBillEntriesHaveBatchAndExpiry(this.stkIoBillEntryList, this, '审核', requireOpts)) {
          return;
        }
        if (!assertInboundBillEntriesUniqueBatchExpiry(this.stkIoBillEntryList, this)) {
          return;
        }
        if (!assertInboundBillEntryDatesValid(this.stkIoBillEntryList, this)) {
          return;
        }
        getInWarehouse(id).then(res => {
          if (!assertBillHasActiveEntriesForAudit(res.data.stkIoBillEntryList, this, '低值入库')) {
            return;
          }
          if (!assertInboundBillEntriesHaveBatchAndExpiry(res.data.stkIoBillEntryList, this, '审核', requireOpts)) {
            return;
          }
          if (!assertInboundBillEntriesUniqueBatchExpiry(res.data.stkIoBillEntryList, this)) {
            return;
          }
          if (!assertInboundBillEntryDatesValid(res.data.stkIoBillEntryList, this)) {
            return;
          }
          confirmInboundNearExpiryWarn(
            this,
            res.data.stkIoBillEntryList,
            requireOpts && requireOpts.inboundExpiryWarnDays
          ).then((cont) => {
            if (!cont) {
              return;
            }
            const billNo = res.data.billNo || this.form.billNo || id;
            this.$modal.confirm(
              '确定审核选中的【' + billNo + '】待审核入库单？审核通过后单据生效，将更新库存。'
            ).then(() => {
              this.auditSubmitting = true;
              return auditWarehouse({ id: id, auditBy: auditBy });
            }).then(() => {
              this.$modal.msgSuccess('审核入库成功！');
              this.getList();
              return getInWarehouse(id);
            }).then(response => {
              this.form = response.data;
              this.form.billStatus = '2';
              this.form.billType = '101';
              const entries = response.data.stkIoBillEntryList || [];
              entries.forEach(r => this.initRowLongTermFlag(r));
              this.stkIoBillEntryList = entries;
              this.action = false;
              this.title = '查看入库';
              this.$nextTick(() => this.refreshDetailSummary());
            }).catch(() => {}).finally(() => {
              this.auditSubmitting = false;
            });
          });
        }).catch(() => {});
      });
    },
    /** 弹窗内打印（仅已审核单据） */
    handleModalPrint() {
      if (!this.form || !this.form.id) {
        this.$modal.msgWarning('缺少单据信息，无法打印');
        return;
      }
      if (String(this.form.billStatus) !== '2') {
        this.$modal.msgWarning('请先完成审核后再打印');
        return;
      }
      this.handlePrint(this.form, true);
    },
    /** 弹窗内新增单据：不关弹窗；走列表「新增」同款初始化，并用 props+key 强制切到添加入库 */
    handleModalNewBill() {
      if (this.submitLoading || this.auditSubmitting) {
        return;
      }
      const hasContent = !!(this.form && this.form.id)
        || (Array.isArray(this.stkIoBillEntryList) && this.stkIoBillEntryList.length > 0);
      const startNew = () => {
        this.checkedStkIoBillEntry = [];
        // 先切可编辑态与标题，再清空并重挂，避免仍停在「查看入库」
        this.action = true;
        this.title = '添加入库';
        this.handleAdd();
        // 防止 resetFields 把上一张已审单字段残留；连续制单保存依赖 billStatus
        this.form.id = null;
        this.form.billNo = null;
        this.$set(this.form, 'billStatus', '1');
        this.$set(this.form, 'billType', '101');
        this.editDialogKey += 1;
        this.$nextTick(() => {
          this.action = true;
          this.title = '添加入库';
          this.$set(this.form, 'billStatus', '1');
          this.$set(this.form, 'billType', '101');
          this.refreshDetailSummary();
        });
      };
      if (!hasContent) {
        startNew();
        return;
      }
      this.$modal.confirm('将清空当前单据并开始新增，是否继续？').then(() => {
        setTimeout(() => startNew(), 100);
      }).catch(() => {});
    },
    /** 删除按钮操作 */
    handleDelete(row) {
      const ids = row.id || this.ids;
      this.$modal.confirm('是否确认删除入库编号为"' + ids + '"的数据项？').then(function() {
        return delWarehouse(ids);
      }).then(() => {
        this.getList();
        this.$modal.msgSuccess("删除成功");
      }).catch(() => {});
    },
    /** 入库明细序号 */
    rowStkIoBillEntryIndex({ row, rowIndex }) {
      row.index = rowIndex + 1;
    },
    warehouseListIndex({ row, rowIndex }) {
      row.index = (this.queryParams.pageNum - 1) * this.queryParams.pageSize + rowIndex + 1;
    },
    /** 入库明细添加按钮操作 */
    handleAddStkIoBillEntry() {
      let obj = {};
      obj.materialId = "";
      obj.qty = "";
      obj.unitPrice = "";
      obj.amt = "";
      obj.batchNo = "";
      obj.batchNumber = "";
      obj.beginTime = "";
      obj.endTime = "";
      obj.mainBarcode = "";
      obj.subBarcode = "";
      obj.barcodeInput = "";
      obj.remark = "";

      this.initRowLongTermFlag(obj);
      this.stkIoBillEntryList.push(obj);
      this.refreshDetailSummary();
    },
    /** 条码录入回车/失焦：解析主辅条码、批号效期，并按主条码(udi_no)匹配产品档案 */
    onBarcodeInputEnter(row) {
      const raw = (row.barcodeInput || "").trim();
      if (!raw) return;
      try {
        const res = jxTm(raw);
        if (res && res.ztm) {
          row.mainBarcode = res.ztm || "";
          row.subBarcode = (res.ftm != null ? res.ftm : "") || "";
          if (res.ph != null) row.batchNumber = res.ph;
          if (res.yxq) row.endTime = res.yxq;
          if (res.scrq) row.beginTime = res.scrq;
        } else {
          row.mainBarcode = raw;
        }
        this.initRowLongTermFlag(row);
        this.fetchMaterialByMainBarcode(row);
      } catch (e) {
        row.mainBarcode = raw;
        this.initRowLongTermFlag(row);
        this.fetchMaterialByMainBarcode(row);
      }
    },
    /** 主条码失焦：按主条码(udi_no)匹配产品档案并带出 */
    onMainBarcodeBlur(row) {
      const main = (row.mainBarcode || "").trim();
      if (!main) return;
      this.fetchMaterialByMainBarcode(row);
    },
    /** 根据主条码(udi_no)请求产品档案并回填到当前行 */
    fetchMaterialByMainBarcode(row) {
      const main = (row.mainBarcode || "").trim();
      if (!main) return;
      getMaterialByMainBarcode(main).then(res => {
        if (res && res.data) {
          row.materialId = res.data.id;
          row.material = res.data;
          row.unitPrice = res.data.price != null ? res.data.price : "";
          this.qtyChange(row);
        } else {
          this.$message.warning("未找到主条码(udi_no)或编码对应的产品档案");
        }
      }).catch(() => {
        this.$message.warning("未找到主条码(udi_no)或编码对应的产品档案");
      });
    },
    /** 顶部扫描条码：回车后解析主/辅条码，匹配产品档案并新增一行明细 */
    onScanBarcodeSubmit() {
      const raw = (this.scanBarcodeInput || "").trim();
      if (!raw) return;
      let mainBarcode = raw;
      let subBarcode = "";
      let batchNumber = "";
      let beginTime = "";
      let endTime = "";
      try {
        const res = jxTm(raw);
        if (res && res.ztm) {
          mainBarcode = res.ztm || raw;
          subBarcode = (res.ftm != null ? res.ftm : "") || "";
          if (res.ph != null) batchNumber = res.ph;
          if (res.yxq) endTime = res.yxq;
          if (res.scrq) beginTime = res.scrq;
        }
      } catch (e) {
        // 解析失败时整条作为主条码
      }
      const main = mainBarcode.trim();
      if (!main) {
        this.scanBarcodeInput = "";
        return;
      }
      getMaterialByMainBarcode(main).then(res => {
        if (res && res.data) {
          const mat = res.data;
          const unitPrice = mat.price != null ? mat.price : "";
          const qty = 1;
          const amt = (unitPrice && qty) ? this.calcLineAmt(qty, unitPrice) : "";
          const row = {
            materialId: mat.id,
            material: mat,
            qty: qty,
            unitPrice: unitPrice,
            amt: amt,
            batchNo: "",
            batchNumber: batchNumber,
            beginTime: beginTime,
            endTime: endTime,
            mainBarcode: mainBarcode,
            subBarcode: subBarcode,
            barcodeInput: "",
            remark: ""
          };
          this.initRowLongTermFlag(row);
          this.stkIoBillEntryList.push(row);
          this.scanBarcodeInput = "";
          this.$message.success("已根据条码添加明细");
          this.refreshDetailSummary();
          this.$nextTick(() => {
            if (this.$refs.scanBarcodeInputRef) {
              this.$refs.scanBarcodeInputRef.focus();
            }
          });
        } else {
          this.$message.warning("未找到主条码(udi_no)或编码对应的产品档案，请检查条码或产品档案中的UDI码");
        }
      }).catch(() => {
        this.$message.warning("未找到主条码(udi_no)或编码对应的产品档案");
      });
    },
    /** 入库明细删除按钮操作 */
    handleDeleteStkIoBillEntry() {
      if (this.checkedStkIoBillEntry.length == 0) {
        this.$modal.msgError("请先选择要删除的入库明细数据");
      } else {
        const stkIoBillEntryList = this.stkIoBillEntryList;
        const checkedStkIoBillEntry = this.checkedStkIoBillEntry;
        this.stkIoBillEntryList = stkIoBillEntryList.filter(function(item) {
          return checkedStkIoBillEntry.indexOf(item.index) == -1
        });
        this.refreshDetailSummary();
      }
    },
    /** 明细行复制：在下方新增一行，产品等信息保留，数量/批号/生产日期/有效期清空 */
    handleCopyStkIoBillEntry(row, rowIndex) {
      if (!row) return;
      const list = this.stkIoBillEntryList || [];
      const idx = typeof rowIndex === 'number' && rowIndex >= 0 ? rowIndex : list.indexOf(row);
      if (idx < 0) return;
      const cloned = JSON.parse(JSON.stringify(row));
      delete cloned.id;
      delete cloned.entryId;
      delete cloned.index;
      cloned.qty = "";
      cloned.amt = "";
      cloned.batchNumber = "";
      cloned.batchNo = "";
      cloned.beginTime = "";
      cloned.endTime = "";
      this.initRowLongTermFlag(cloned);
      list.splice(idx + 1, 0, cloned);
      this.stkIoBillEntryList = list.slice();
      this.refreshDetailSummary();
    },
    /** 明细行删除（直接删，不弹确认） */
    handleDeleteStkIoBillEntryRow(row, rowIndex) {
      const list = this.stkIoBillEntryList || [];
      const idx = typeof rowIndex === 'number' && rowIndex >= 0 ? rowIndex : list.indexOf(row);
      if (idx < 0) return;
      this.stkIoBillEntryList.splice(idx, 1);
      this.stkIoBillEntryList = this.stkIoBillEntryList.slice();
      this.checkedStkIoBillEntry = [];
      this.detailSelectedRowMap = {};
      this.refreshDetailSummary();
    },
    /** 复选框选中数据 */
    handleStkIoBillEntrySelectionChange(selection) {
      this.checkedStkIoBillEntry = selection.map(item => item.index);
      const pageIndices = (this.stkIoBillEntryList || []).map((row, idx) => idx);
      pageIndices.forEach((idx) => {
        if (this.detailSelectedRowMap[idx]) {
          this.$delete(this.detailSelectedRowMap, idx);
        }
      });
      (selection || []).forEach((row) => {
        const idx = this.stkIoBillEntryList.indexOf(row);
        if (idx >= 0) {
          this.$set(this.detailSelectedRowMap, idx, true);
        }
      });
    },
    /** 导出按钮操作 */
    handleExport() {
      const params = { ...this.queryParams };
      this.download('warehouse/warehouse/export', params, `warehouse_${new Date().getTime()}.xlsx`)
    },
    refDingdan() {
      if(!this.form.warehouseId) {
        this.$message({ message: '请先选择仓库', type: 'warning' })
        return
      }

      //打开"弹窗组件"
      this.DialogDingdanComponentShow = true
      this.warehouseValue = this.form.warehouseId;
      this.departmentValue = this.form.departmentId;
      this.supplierValue = this.form.supplerId;
      this.materialValue = null; // 耗材筛选初始为空
    },
    selectDingdanData(val) {
      // 假设 val 是科室申请单对象或数组，取 id
      const dingdanId = Array.isArray(val) ? val[0].id : val.id;
      if (!dingdanId) return;

      const dingdanIdStr = String(dingdanId);
      var param = {
        dingdanId: dingdanIdStr
      };
      createRkEntriesByDingdan(param).then(response => {
        if (response && response.data) {
          this.form = response.data;
          const entries = response.data.stkIoBillEntryList || [];
          entries.forEach(r => this.initRowLongTermFlag(r));
          this.stkIoBillEntryList = entries;
          this.form.billStatus = '1';
          this.form.billType = '101';
          this.DialogDingdanComponentShow = false;
          this.$nextTick(() => this.refreshDetailSummary());
        }
      }).catch(() => {
        this.$message.error("加载科室申请单明细失败");
      });
    },
    closeDingdanDialog() {
      //关闭订单选择界面
      this.DialogDingdanComponentShow = false
    }
  }
};
</script>

<style scoped>
/* 内部弹窗：限制在主内容区；四周灰边等宽（嵌套 RK 层单独处理） */
::v-deep .local-modal-mask:not(.material-filter-mask--nested){
  position: absolute;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  background: rgba(0,0,0,0.35);
  z-index: 1000;
  display: flex;
  align-items: stretch;
  justify-content: stretch;
  padding: 8px;
  box-sizing: border-box;
}

::v-deep .local-modal-mask.is-nested-material-open:not(.material-filter-mask--nested){
  padding: 0 !important;
}

::v-deep .local-modal-content{
  background: #fff;
  width: 100%;
  height: 100%;
  max-height: 100%;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  padding-bottom: 0;
  box-sizing: border-box;
  border-radius: 6px;
  box-shadow: 0 8px 28px rgba(0, 0, 0, 0.18);
}

::v-deep .material-filter-mask--nested > .local-modal-content {
  overflow: hidden !important;
}

::v-deep .modal-header{
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 8px;
  border-bottom: 1px solid #EBEEF5;
  background: #EBEEF5;
  min-height: 40px;
  flex-shrink: 0;
}

::v-deep .modal-title{
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  line-height: 1.4;
}

::v-deep .close-btn{
  border: none;
  background: transparent;
}

::v-deep .close-btn:hover{
  background: #f56c6c !important;
  border-color: #f56c6c !important;
  color: #fff !important;
}

::v-deep .modal-footer{
  padding: 16px 24px;
  text-align: right;
  border-top: 1px solid #EBEEF5;
  background: #F5F7FA;
  margin-top: 10px;
}

::v-deep .modal-footer .el-button{
  margin-left: 12px;
}

::v-deep .local-modal-content .el-form{
  flex: 1;
  overflow: visible;
  padding: 4px 0 0;
  background: #fff;
  box-shadow: none;
  margin-bottom: 0;
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
  align-content: flex-start;
  box-sizing: border-box;
}

/* 表格样式优化 */
.el-table {
  border-radius: 8px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.05);
  margin-bottom: 10px;
}

.apply-table-panel > .apply-main-table {
  border-radius: 0;
  box-shadow: none;
  margin-bottom: 0;
}

.apply-pager-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 4px 12px;
  min-height: 0;
  padding: 0;
  box-sizing: border-box;
}
.apply-pager-bar .pagination-summary {
  flex: 1 1 auto;
  min-width: 200px;
  margin-left: 12px;
  padding-left: 4px;
  font-size: 13px;
  color: #606266;
  line-height: 28px;
}
.apply-pager-bar .pagination-summary .summary-label,
.apply-pager-bar .pagination-summary .summary-text {
  font-weight: 600;
  color: #606266;
}
.apply-pager-bar .pagination-summary .summary-amt {
  color: #f56c6c;
  font-weight: 600;
}
.apply-pager-bar .pagination-container {
  margin-top: 0 !important;
  margin-left: auto;
}
.apply-pagination-wrap.apply-pager-bar {
  margin-top: 0;
}

.el-table td {
  padding: 12px 0;
  color: #606266;
  border-bottom: 1px solid #EBEEF5;
}

.el-table tr:hover > td {
  background-color: #F5F7FA !important;
  transition: all 0.3s;
}

/* 引用配送单 + 扫描条码：表头同一行，标签不换行，输入铺满各自列 */
.delivery-scan-toolbar-row {
  margin-bottom: 8px;
}
.delivery-scan-toolbar-row .delivery-ref-form-item,
.delivery-scan-toolbar-row .detail-scan-form-item {
  margin-bottom: 0;
}
.delivery-scan-toolbar-row .delivery-ref-form-item .el-form-item__label,
.delivery-scan-toolbar-row .detail-scan-form-item .el-form-item__label,
::v-deep .apply-modal-row-delivery-scan .delivery-ref-form-item .el-form-item__label,
::v-deep .apply-modal-row-delivery-scan .detail-scan-form-item .el-form-item__label{
  white-space: nowrap;
}
.delivery-scan-toolbar-row .el-form-item__content,
::v-deep .apply-modal-row-delivery-scan .delivery-ref-form-item .el-form-item__content,
::v-deep .apply-modal-row-delivery-scan .detail-scan-form-item .el-form-item__content{
  line-height: 32px;
}
/* 扫描条码：162px；引用配送单输入框 162px，整组预留按钮宽度，避免盖住「引用」 */
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-row-delivery-scan .apply-modal-field--compact .el-form-item__content {
  max-width: 162px;
}
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-row-delivery-scan .apply-modal-field--delivery-ref {
  overflow: visible !important;
  margin-right: 8px;
}
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-row-delivery-scan .apply-modal-field--delivery-ref .el-form-item,
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-row-delivery-scan .apply-modal-field--delivery-ref .el-form-item__content {
  overflow: visible !important;
  max-width: none !important;
}
/* 整组宽度 = 输入162 + 引用按钮，列宽跟着走，扫描条码不会压上来 */
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-row-delivery-scan .delivery-ref-form-item .el-input-group {
  width: 230px !important;
  max-width: 230px !important;
  display: inline-flex !important;
  box-sizing: border-box;
}
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-row-delivery-scan .delivery-ref-form-item .el-input-group > .el-input__inner {
  width: 162px !important;
  flex: 0 0 162px;
  box-sizing: border-box;
}
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-row-delivery-scan .detail-scan-form-item .el-input,
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-row-delivery-scan .scan-barcode-input {
  width: 162px !important;
  max-width: 162px !important;
}
/* 引用配送单：右侧「引用」按钮与输入框同高，占满剩余宽度 */
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-row-delivery-scan .delivery-ref-form-item .el-input-group__append {
  padding: 0;
  flex: 1 1 auto;
  min-width: 60px;
  background: #f5f7fa;
  border-color: #dcdfe6;
  box-sizing: border-box;
}
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-row-delivery-scan .delivery-ref-form-item .el-input-group__append .el-button {
  margin: 0;
  width: 100%;
  height: 30px;
  min-height: 30px;
  padding: 0 8px;
  line-height: 30px;
  border: none;
  border-radius: 0;
  background: transparent;
  color: #606266;
}
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-row-delivery-scan .delivery-ref-form-item .el-input--small .el-input__inner {
  height: 32px;
  line-height: 32px;
}
.delivery-scan-toolbar-row .scan-barcode-input .el-input-group__prepend {
  padding: 0 8px;
}

/* 按钮样式 */
.el-button--text {
  padding: 0 4px;
}

.el-button--text:hover {
  color: #409EFF;
}

/* 搜索区域：卡片样式由外层 .form-fields-container.list-query-panel 承担，内层 el-form 不再重复包一层 */
.list-query-panel .el-form {
  width: 100%;
  max-width: 100%;
  box-sizing: border-box;
  background: transparent;
  padding: 0;
  border: none;
  border-radius: 0;
  box-shadow: none;
  margin-bottom: 0;
}

.list-query-panel .el-form .el-row {
  margin-bottom: 8px;
}

.list-query-panel .el-form .el-row:last-child {
  margin-bottom: 0;
}

.list-query-panel .el-form .el-form-item {
  margin-bottom: 0;
}

.list-query-panel .el-form .query-row-first {
  margin-bottom: 10px;
}

.list-query-panel .el-form .query-row-first-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  width: 100%;
}

.list-query-panel .el-form .apply-query-field,
.list-query-panel .el-form .query-row-first-inner .apply-query-input {
  width: 170px;
  flex-shrink: 0;
}

.list-query-panel .el-form .query-row-first-inner .more-search-select-wrap.apply-query-field > * {
  width: 100%;
}

.list-query-panel .el-form .query-row-second .apply-query-field.el-select {
  width: 170px;
}

.list-query-panel .el-form .query-row-first-inner .query-actions {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.list-query-panel .el-form .query-row-first-inner .query-actions .el-button + .el-button {
  margin-left: 0;
}

.list-query-panel .el-form .query-row-second {
  margin-bottom: 0;
  margin-top: 0;
  padding-top: 0;
  border-top: none;
}

.list-query-panel .el-form .apply-date-type-group {
  margin-right: 10px;
}

.list-query-panel .el-form .apply-query-date.el-date-editor {
  width: 200px;
}

/* 第一行查询条件左对齐紧凑布局 */
.list-query-panel .el-form .query-row-left .el-col {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
}

.list-query-panel .el-form .query-row-left .query-item-inline {
  display: inline-block;
  margin-right: 16px;
  margin-bottom: 0;
  vertical-align: top;
}

.list-query-panel .el-form .query-row-left .query-item-inline:last-child {
  margin-right: 0;
}

/* 统一控制查询条件输入框宽度 */
.list-query-panel .el-form .query-row-left .query-item-inline .el-input {
  width: 180px;
}

.list-query-panel .el-form .query-row-left .query-item-inline .query-select-wrapper {
  width: 180px;
  display: inline-block;
}

.list-query-panel .el-form .query-row-left .query-item-inline .query-select-wrapper > * {
  width: 100%;
}

.list-query-panel .el-form .query-row-left .query-item-inline .el-select {
  width: 150px;
}

/* 单据状态对齐到仓库下面 - 使用margin-left对齐到第三个位置 */
/* 计算：入库单号(80px label + 180px input + 16px margin) + 供应商(80px label + 180px input + 16px margin) = 552px */
.list-query-panel .el-form .query-row-left .query-item-aligned {
  margin-left: 552px;
}

/* 按钮对齐到仓库下面 - 按钮没有label，所以对齐到仓库input的开始位置 */
/* 仓库起始位置 552px + label 80px = 632px */
.list-query-panel .el-form .query-row-left .query-button-aligned {
  margin-left: 632px;
  display: inline-block;
}

/* 确保第三行的按钮单独显示 */
.list-query-panel .el-form .query-row-left:last-child {
  min-height: 32px;
}

.list-query-panel .el-form .query-row-left:last-child .el-col {
  flex-wrap: nowrap;
}

/* 第二行：inline 表单下列内强制块级，避免日期区溢出盖住「单据状态」 */
.list-query-panel .el-form .query-row-second > .el-col > .el-form-item {
  display: block !important;
  width: 100% !important;
  box-sizing: border-box;
  vertical-align: top;
}

.list-query-panel .el-form .query-row-second .el-form-item:not(.query-date-range-form-item) {
  white-space: nowrap;
}

.list-query-panel .el-form .query-row-second .query-date-range-form-item {
  white-space: normal;
}

.list-query-panel .el-form .query-row-second .query-date-range-form-item .el-form-item__content {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 8px;
  max-width: 100%;
}

.list-query-panel .el-form .query-row-second .el-form-item:not(.query-date-range-form-item) .el-form-item__content {
  display: flex;
  align-items: center;
  flex-wrap: nowrap;
}

.list-query-panel .el-form .query-row-second-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 12px;
}

.list-query-panel .el-form .query-row-second > .query-row-second-inner > .el-form-item {
  display: inline-flex !important;
  width: auto !important;
  margin-right: 0 !important;
  margin-bottom: 0 !important;
  flex: 0 0 auto;
  vertical-align: middle;
}

.list-query-panel .el-form .query-row-second-inner .query-date-range-form-item .el-form-item__content {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 8px;
}

/* 弹窗内三块区域：与标题栏同宽铺满（标题栏灰条为整行宽） */
::v-deep .local-modal-content .apply-modal-query-panel,
::v-deep .local-modal-content .apply-modal-toolbar.list-toolbar,
::v-deep .local-modal-content .apply-modal-table-panel{
  margin-left: 0;
  margin-right: 0;
  width: 100%;
  max-width: 100%;
  box-sizing: border-box;
}

::v-deep .local-modal-content .apply-modal-query-panel{
  margin-top: 0;
  margin-bottom: 0;
  flex-shrink: 0;
  padding: 6px 8px 8px;
  border-radius: 0;
  border-left: none;
  border-right: none;
}

::v-deep .local-modal-content .apply-modal-query-panel .el-row{
  margin-bottom: 8px;
}

::v-deep .local-modal-content .apply-modal-query-panel .el-row:last-child{
  margin-bottom: 0;
}

::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-row-delivery-scan .el-form-item{
  margin-bottom: 0;
}

::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row.el-row{
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 12px;
  margin-left: 0 !important;
  margin-right: 0 !important;
  padding-left: 12px;
  box-sizing: border-box;
}

::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row > .el-col{
  width: auto !important;
  flex: 0 0 auto;
  max-width: none;
  padding-left: 0 !important;
  padding-right: 0 !important;
}

::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .el-form-item{
  margin-bottom: 0;
  white-space: nowrap;
}

::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .el-form-item.apply-modal-label-required .el-form-item__label,
::v-deep .local-modal-content .apply-modal-query-panel .el-form-item.apply-modal-label-required .el-form-item__label{
  color: #f56c6c !important;
}

::v-deep .local-modal-content .apply-modal-query-panel .el-form-item.apply-modal-label-required.is-required .el-form-item__label::before{
  content: none !important;
  display: none !important;
  margin-right: 0 !important;
}

::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .form-item-header-supplier .el-form-item__label{
  overflow: visible;
  padding-right: 6px;
}

::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--standard .el-input,
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--standard .el-select,
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--standard .el-date-editor,
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--standard .el-form-item__content > *{
  width: 140px !important;
  max-width: 140px !important;
}

::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--date .el-date-editor{
  width: 150px !important;
  max-width: 150px !important;
}

/* 单据号 / 供应商：同宽紧凑输入（162px） */
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-field--compact .el-form-item__content,
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-compact-field-col .el-form-item__content{
  max-width: 162px;
}
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--compact .el-input,
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-form-row .apply-modal-field--compact .el-select,
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-field--compact .el-input,
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-field--compact .header-field-supplier-readonly,
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-field--compact .header-field-select-compact,
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-compact-field-col .el-input,
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-compact-field-col .header-field-supplier-readonly,
::v-deep .local-modal-content .apply-modal-query-panel .apply-modal-compact-field-col .header-field-select-compact{
  width: 162px !important;
  max-width: 162px !important;
}
::v-deep .local-modal-content .apply-modal-query-panel .form-item-header-billno ::v-deep .el-input__inner,
::v-deep .local-modal-content .apply-modal-query-panel .form-item-header-supplier ::v-deep .el-input__inner {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 弹窗内明细表区：与列表 apply-table-panel 同款白卡片 */
::v-deep .local-modal-content .apply-modal-table-panel{
  margin-top: 0;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  background: #fff;
  border: 1px solid #e8ecf1;
  border-radius: 10px;
  box-shadow: 0 6px 20px rgba(15, 23, 42, 0.05);
  overflow: hidden;
}

::v-deep .local-modal-content .apply-modal-toolbar{
  flex-shrink: 0;
  margin-top: 4px !important;
  margin-bottom: 4px !important;
  border-radius: 0;
  border-left: none;
  border-right: none;
}

::v-deep .local-modal-content .apply-modal-detail-title{
  font-size: 14px;
  font-weight: 600;
  color: #334155;
  margin-right: 4px;
  line-height: 32px;
}

::v-deep .local-modal-content .apply-modal-table-panel .table-wrapper{
  margin-top: 0;
  overflow: hidden;
  flex: 1;
  min-height: 0;
  width: 100%;
  max-width: 100%;
  box-sizing: border-box;
  padding-bottom: 0;
  display: flex;
  flex-direction: column;
  background-color: #f1f5f9;
}

::v-deep .local-modal-content .apply-modal-table-panel .apply-detail-table{
  margin-bottom: 0 !important;
  box-shadow: none;
  flex: 1;
  min-height: 0;
  height: 100% !important;
  border-bottom: none !important;
}

/* 明细表可编辑列：与「数量」列同尺度（约 98px，small） */
::v-deep .local-modal-content .modal-detail-section .el-table .detail-input-compact{
  width: 98px !important;
  max-width: 98px;
}
::v-deep .local-modal-content .modal-detail-section .el-table .detail-input-compact.el-date-editor.el-input{
  width: 98px !important;
}

/* 明细表紧凑行高：单元格与输入框 */
::v-deep .local-modal-content .modal-detail-section .el-table ::v-deep tbody td.el-table__cell {
  padding: 4px 0 !important;
}
::v-deep .local-modal-content .modal-detail-section .el-table ::v-deep tbody td.el-table__cell > .cell {
  padding-left: 6px !important;
  padding-right: 6px !important;
  line-height: 1.35;
}
::v-deep .local-modal-content .modal-detail-section .el-table ::v-deep thead th.el-table__cell {
  padding: 6px 0 !important;
}
::v-deep .local-modal-content .modal-detail-section .el-table ::v-deep .el-input--small .el-input__inner {
  height: 28px !important;
  line-height: 28px !important;
  padding: 0 6px !important;
  font-size: 13px !important;
}
::v-deep .local-modal-content .modal-detail-section .el-table ::v-deep .el-date-editor--date.el-input--small {
  height: 28px !important;
}
::v-deep .local-modal-content .modal-detail-section .el-table ::v-deep .el-date-editor--date .el-input__inner {
  height: 28px !important;
  line-height: 28px !important;
}

/* 批号 / 有效期等可编辑列外层容器 */
::v-deep .local-modal-content .modal-detail-section .el-table .detail-cell-edit-wrap{
  text-align: left;
  padding: 0;
}
/* 查看单据：明细数量/批号/日期保持输入框外观，但不可聚焦、修改、打开日期面板 */
::v-deep .local-modal-content .modal-detail-section .el-table .detail-cell-locked {
  pointer-events: none;
  user-select: none;
}
::v-deep .local-modal-content .modal-detail-section .el-table .detail-cell-locked .el-input__inner,
::v-deep .local-modal-content .modal-detail-section .el-table .detail-cell-locked .el-range-input {
  background-color: #fff !important;
  color: #606266 !important;
  cursor: default !important;
  -webkit-text-fill-color: #606266;
}
/* 批号：单行输入 */
::v-deep .local-modal-content .modal-detail-section .el-table .detail-batch-wrap{
  width: 100%;
}
/* 有效期：日期选择器与「长期」勾选项同行紧凑排布 */
::v-deep .local-modal-content .modal-detail-section .el-table .detail-expiry-wrap{
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  gap: 4px;
}
::v-deep .local-modal-content .modal-detail-section .el-table .detail-expiry-wrap .detail-date-expiry,
::v-deep .local-modal-content .modal-detail-section .el-table .detail-expiry-wrap .detail-expiry-date-wrap{
  flex: 1 1 auto;
  min-width: 0;
}
::v-deep .local-modal-content .modal-detail-section .el-table .detail-long-term-check{
  flex: 0 0 auto;
  margin-left: 0;
  margin-right: 0;
}
::v-deep .local-modal-content .modal-detail-section .el-table .detail-long-term-check ::v-deep .el-checkbox__label {
  padding-left: 4px;
  font-size: 12px;
}
/* 有效期：避免日历/清空图标压住日期文字 */
::v-deep .local-modal-content .modal-detail-section .el-table .detail-date-expiry{
  width: 100% !important;
  max-width: none !important;
  min-width: 0 !important;
}
::v-deep .local-modal-content .modal-detail-section .el-table .detail-date-expiry.el-date-editor.el-input{
  width: 100% !important;
  min-width: 0 !important;
}
::v-deep .local-modal-content .modal-detail-section .el-table .detail-begin-date-wrap{
  width: 100%;
}
::v-deep .local-modal-content .modal-detail-section .el-table .detail-date-begin{
  width: 100% !important;
  max-width: none !important;
  min-width: 0 !important;
}
::v-deep .local-modal-content .modal-detail-section .el-table .detail-date-begin.el-date-editor.el-input{
  width: 100% !important;
  min-width: 0 !important;
}
::v-deep .local-modal-content .modal-detail-section .el-table ::v-deep .detail-date-expiry .el-input__prefix,
::v-deep .local-modal-content .modal-detail-section .el-table ::v-deep .detail-date-expiry .el-input__suffix {
  display: none !important;
}
::v-deep .local-modal-content .modal-detail-section .el-table ::v-deep .detail-date-expiry .el-input__inner {
  padding-left: 6px !important;
  padding-right: 6px !important;
}
::v-deep .local-modal-content .modal-detail-section .el-table ::v-deep .detail-date-begin .el-input__prefix,
::v-deep .local-modal-content .modal-detail-section .el-table ::v-deep .detail-date-begin .el-input__suffix {
  display: none !important;
}
::v-deep .local-modal-content .modal-detail-section .el-table ::v-deep .detail-date-begin .el-input__inner {
  padding-left: 6px !important;
  padding-right: 6px !important;
  text-align: left !important;
  letter-spacing: 0;
}
/* 有值时隐藏灰色占位符（勿改 font-size，避免日期显示异常） */
::v-deep .local-modal-content .modal-detail-section .el-table ::v-deep .el-date-editor.detail-date-has-value .el-input__inner::placeholder,
::v-deep .local-modal-content .modal-detail-section .el-table ::v-deep .el-date-editor.detail-date-has-value .el-input__inner::-webkit-input-placeholder {
  color: transparent !important;
  opacity: 0 !important;
}

/* 弹窗内表单紧凑布局 */
::v-deep .local-modal-content .modal-form-compact .el-row{
  margin-bottom: 6px;
}

::v-deep .local-modal-content .modal-form-compact .el-form-item{
  margin-bottom: 0;
}

::v-deep .local-modal-content .modal-form-compact .el-input,
::v-deep .local-modal-content .modal-form-compact .el-select,
::v-deep .local-modal-content .modal-form-compact .el-date-picker{
  width: 140px;
  max-width: 140px;
}

/* 单据号：列宽适中，过长时省略号，悬停看全文 */
::v-deep .local-modal-content .modal-form-compact .form-item-header-billno .el-input{
  width: 162px !important;
  max-width: 162px !important;
}
::v-deep .local-modal-content .modal-form-compact .form-item-header-billno ::v-deep .el-input__inner {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 供应商：与单据号同宽，过长省略 */
::v-deep .local-modal-content .modal-form-compact .form-item-header-supplier .el-form-item__content{
  line-height: normal;
  max-width: 162px;
}
::v-deep .local-modal-content .modal-form-compact .form-item-header-supplier .header-field-supplier-readonly,
::v-deep .local-modal-content .modal-form-compact .form-item-header-supplier .header-field-select-compact{
  width: 162px !important;
  max-width: 162px !important;
}
::v-deep .local-modal-content .modal-form-compact .form-item-header-supplier ::v-deep .header-field-select-compact .el-input__inner {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 保留旧 class 兼容（若别处引用） */
::v-deep .local-modal-content .modal-form-compact .form-item-header-wide .el-form-item__content{
  line-height: normal;
}
::v-deep .local-modal-content .modal-form-compact .form-item-header-wide .header-field-textarea,
::v-deep .local-modal-content .modal-form-compact .form-item-header-wide .header-field-select-wide{
  width: 100% !important;
  max-width: 100% !important;
}
::v-deep .local-modal-content .modal-form-compact .form-item-header-wide ::v-deep .header-field-textarea .el-textarea__inner {
  min-height: 28px !important;
  line-height: 1.45 !important;
  padding: 4px 8px;
  word-break: break-all;
  white-space: pre-wrap;
  resize: none;
}
::v-deep .local-modal-content .modal-form-compact .form-item-header-wide ::v-deep .header-field-select-wide .el-input__inner {
  height: auto !important;
  min-height: 28px;
  line-height: 1.45 !important;
  white-space: normal !important;
  word-break: break-all;
  padding-top: 4px;
  padding-bottom: 4px;
}

/* 缩小所有输入框高度 */
::v-deep .local-modal-content .modal-form-compact .el-input__inner{
  height: 28px !important;
  line-height: 28px !important;
  font-size: 13px !important;
}

::v-deep .local-modal-content .modal-form-compact .el-input__icon{
  line-height: 28px !important;
}

::v-deep .local-modal-content .modal-form-compact .el-select .el-input__inner{
  height: 28px !important;
  line-height: 28px !important;
}

::v-deep .local-modal-content .modal-form-compact .el-date-editor.el-input{
  height: 28px !important;
}

::v-deep .local-modal-content .modal-form-compact .el-date-editor .el-input__inner{
  height: 28px !important;
  line-height: 28px !important;
}

::v-deep .local-modal-content .modal-form-compact .el-form-item{
  margin-bottom: 0;
}

::v-deep .local-modal-content .modal-form-compact .el-form-item__content{
  margin-left: 0 !important;
  line-height: 28px;
}

::v-deep .local-modal-content .modal-form-compact .el-form-item__label{
  text-align: left;
  padding-right: 6px;
  line-height: 28px;
  height: 28px;
  font-size: 13px;
}

/* 弹窗内表格：高度由 el-table :height 控制；外层不滚动，表体在表内滚动，合计行贴在表底 */
::v-deep .local-modal-content .table-wrapper{
  flex: 1;
  min-height: 0;
  overflow: hidden;
  margin-top: 10px;
  padding-bottom: 4px;
}

::v-deep .local-modal-content .modal-detail-section .el-table{
  width: 100%;
}

/* 明细框表头：与耗材产品维护主表一致（冷静灰蓝） */
::v-deep .local-modal-content .modal-detail-section .apply-detail-table th,
::v-deep .local-modal-content .modal-detail-section .apply-detail-table thead th,
::v-deep .local-modal-content .modal-detail-section .apply-detail-table th.is-leaf {
  background-color: #f1f5f9 !important;
  color: #334155 !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  border-right-color: #e2e8f0 !important;
  border-bottom-color: #e2e8f0 !important;
}

::v-deep .local-modal-content .modal-detail-section .apply-detail-table th .cell,
::v-deep .local-modal-content .modal-detail-section .apply-detail-table thead th .cell {
  color: #334155 !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  text-align: center !important;
  line-height: 20px !important;
}
::v-deep .local-modal-content .modal-detail-section .apply-detail-table th.detail-th-accent,
::v-deep .local-modal-content .modal-detail-section .apply-detail-table th.detail-th-accent.el-table__cell,
::v-deep .local-modal-content .modal-detail-section .apply-detail-table th.detail-th-accent .cell {
  color: #513AEF !important;
}
::v-deep .local-modal-content .modal-detail-section .apply-detail-table th,
::v-deep .local-modal-content .modal-detail-section .apply-detail-table thead th,
::v-deep .local-modal-content .modal-detail-section .apply-detail-table th.is-leaf {
  height: 42px !important;
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  vertical-align: middle !important;
}

/* 表体横向滚动条与合计行错开（非明细表保留底部内边距） */
::v-deep .local-modal-content .modal-detail-section .el-table:not(.apply-detail-table) .el-table__body-wrapper {
  padding-bottom: 4px;
  box-sizing: border-box;
  overflow-x: auto !important;
  overflow-y: auto !important;
}
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__body-wrapper {
  padding-bottom: 0 !important;
  box-sizing: border-box;
  overflow-x: auto !important;
  overflow-y: auto !important;
}

/* 合计行：主表区 + 左侧固定列底部同步，避免被滚动条或固定层盖住 */
::v-deep .local-modal-content .modal-detail-section .el-table:not(.apply-detail-table) .el-table__footer-wrapper {
  position: relative;
  z-index: 10 !important;
  background-color: #fff !important;
  margin-top: 0;
  box-shadow: 0 -1px 0 #ebeef5;
  overflow: visible !important;
}
::v-deep .local-modal-content .modal-detail-section .el-table:not(.apply-detail-table) .el-table__fixed-footer-wrapper {
  z-index: 11 !important;
  background-color: #fff !important;
  overflow: visible !important;
}
::v-deep .local-modal-content .modal-detail-section .apply-detail-table .el-table__footer-wrapper,
::v-deep .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-footer-wrapper {
  background-color: #f1f5f9 !important;
  box-shadow: none !important;
}
::v-deep .local-modal-content .modal-detail-section .apply-detail-table .el-table__footer-wrapper td,
::v-deep .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-footer-wrapper td,
::v-deep .local-modal-content .modal-detail-section .apply-detail-table .el-table__footer-wrapper td.el-table__cell,
::v-deep .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-footer-wrapper td.el-table__cell {
  height: 38px !important;
  min-height: 38px !important;
  padding: 6px 0 !important;
  line-height: 24px !important;
  box-sizing: border-box !important;
  background-color: #f1f5f9 !important;
  color: #f56c6c !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  border-top: 1px solid #e2e8f0 !important;
  border-bottom: none !important;
}
::v-deep .local-modal-content .modal-detail-section .apply-detail-table .el-table__footer-wrapper td .cell,
::v-deep .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-footer-wrapper td .cell {
  color: #f56c6c !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  line-height: 24px !important;
  text-align: center !important;
}
/* 「合计」汉字黑色，数量/金额数字保持蓝 */
::v-deep .local-modal-content .modal-detail-section .apply-detail-table .el-table__footer-wrapper td .cell .apply-summary-label,
::v-deep .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-footer-wrapper td .cell .apply-summary-label {
  color: #303133 !important;
  font-weight: 600 !important;
}
::v-deep .local-modal-content .modal-detail-section .el-table:not(.apply-detail-table) .el-table__footer-wrapper td,
::v-deep .local-modal-content .modal-detail-section .el-table:not(.apply-detail-table) .el-table__fixed-footer-wrapper td {
  padding-top: 6px !important;
  padding-bottom: 6px !important;
  background-color: #f8fafc !important;
  border-bottom: 1px solid #e2e8f0 !important;
}

/* 弹窗内非明细表滚动条：细 */
::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-table__body-wrapper::-webkit-scrollbar,
::v-deep .local-modal-content .el-table:not(.apply-detail-table)::-webkit-scrollbar,
::v-deep .local-modal-content .table-wrapper:not(:has(.apply-detail-table))::-webkit-scrollbar{
  width: 5px !important;
}

::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-table__body-wrapper::-webkit-scrollbar-track,
::v-deep .local-modal-content .el-table:not(.apply-detail-table)::-webkit-scrollbar-track,
::v-deep .local-modal-content .table-wrapper:not(:has(.apply-detail-table))::-webkit-scrollbar-track{
  background: #f1f1f1 !important;
  border-radius: 5px !important;
}

::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-table__body-wrapper::-webkit-scrollbar-thumb,
::v-deep .local-modal-content .el-table:not(.apply-detail-table)::-webkit-scrollbar-thumb,
::v-deep .local-modal-content .table-wrapper:not(:has(.apply-detail-table))::-webkit-scrollbar-thumb{
  background: #c1c1c1 !important;
  border-radius: 5px !important;
}

::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-table__body-wrapper::-webkit-scrollbar-thumb:hover,
::v-deep .local-modal-content .el-table:not(.apply-detail-table)::-webkit-scrollbar-thumb:hover,
::v-deep .local-modal-content .table-wrapper:not(:has(.apply-detail-table))::-webkit-scrollbar-thumb:hover{
  background: #a8a8a8 !important;
}

/* 针对Element UI表格滚动条的通用样式（排除明细表） */
::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-scrollbar__bar.is-vertical{
  width: 5px !important;
}
::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-scrollbar__bar{
  opacity: 1 !important;
}

::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-scrollbar__thumb{
  background-color: #c0c4cc !important;
  border-radius: 3px !important;
  min-height: 8px !important;
}

::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-scrollbar__thumb:hover{
  background-color: #a8a8a8 !important;
}

/* 弹窗内通用滚动条（勿含 app-container，避免影响主列表） */
::v-deep .local-modal-content *::-webkit-scrollbar,
::v-deep .local-modal-mask *::-webkit-scrollbar{
  width: 5px !important;
  height: 5px !important;
}

::v-deep .local-modal-content *::-webkit-scrollbar-track,
::v-deep .local-modal-mask *::-webkit-scrollbar-track{
  background: #f1f1f1 !important;
  border-radius: 4px !important;
}

::v-deep .local-modal-content *::-webkit-scrollbar-thumb,
::v-deep .local-modal-mask *::-webkit-scrollbar-thumb{
  background: #c0c4cc !important;
  border-radius: 3px !important;
}

::v-deep .local-modal-content *::-webkit-scrollbar-thumb:hover,
::v-deep .local-modal-mask *::-webkit-scrollbar-thumb:hover{
  background: #a8a8a8 !important;
}

/* 针对弹窗内非明细表的表格滚动条 */
::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-scrollbar__wrap::-webkit-scrollbar,
::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-table__body-wrapper::-webkit-scrollbar{
  width: 5px !important;
}

::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-scrollbar__wrap::-webkit-scrollbar-thumb,
::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-table__body-wrapper::-webkit-scrollbar-thumb{
  background: #c0c4cc !important;
  border-radius: 3px !important;
  min-width: 4px !important;
}

::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-scrollbar__wrap::-webkit-scrollbar-track,
::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-table__body-wrapper::-webkit-scrollbar-track{
  background: #f1f1f1 !important;
  border-radius: 5px !important;
}

/* 弹窗动画：打开保留短过渡；关闭瞬时（到货验收试点，避免关窗卡顿） */
.modal-fade-enter-active {
  transition: opacity 0.15s ease;
}
.modal-fade-leave-active {
  transition: none !important;
}
.modal-fade-enter, .modal-fade-leave-to {
  opacity: 0;
}

.modal-zoom-enter-active {
  transition: all 0.15s cubic-bezier(0.25, 0.8, 0.25, 1);
  transform-origin: center center;
}
.modal-zoom-leave-active {
  transition: none !important;
  transform-origin: center center;
}
.modal-zoom-enter {
  opacity: 0;
  transform: scale(0.96) translateY(-8px);
}
.modal-zoom-leave-to {
  opacity: 0;
}

/* 确保页面容器有相对定位，以便内部弹窗正确定位 */
.app-container {
  position: relative;
}

/* 嵌套外弹窗高度随遮罩，禁止 95vh 顶破主内容区 */
::v-deep .local-modal-content:not(.material-filter-modal--nested) {
  min-height: 0 !important;
  max-height: 100% !important;
}

::v-deep .purchase-modal-content {
  min-height: 0 !important;
  max-height: 100% !important;
}

/* 弹窗内非明细表表格滚动条：细 */
::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-scrollbar__wrap::-webkit-scrollbar,
::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-table__body-wrapper::-webkit-scrollbar,
::v-deep .purchase-modal-content .el-table .el-scrollbar__wrap::-webkit-scrollbar,
::v-deep .purchase-modal-content .el-table__body-wrapper::-webkit-scrollbar {
  width: 5px !important;
  height: 5px !important;
}

::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-scrollbar__wrap::-webkit-scrollbar-thumb,
::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-table__body-wrapper::-webkit-scrollbar-thumb,
::v-deep .purchase-modal-content .el-table .el-scrollbar__wrap::-webkit-scrollbar-thumb,
::v-deep .purchase-modal-content .el-table__body-wrapper::-webkit-scrollbar-thumb {
  background: #c0c4cc !important;
  border-radius: 3px !important;
  min-width: 4px !important;
  min-height: 8px !important;
}

::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-scrollbar__wrap::-webkit-scrollbar-track,
::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-table__body-wrapper::-webkit-scrollbar-track,
::v-deep .purchase-modal-content .el-table .el-scrollbar__wrap::-webkit-scrollbar-track,
::v-deep .purchase-modal-content .el-table__body-wrapper::-webkit-scrollbar-track {
  background: #f1f1f1 !important;
  border-radius: 5px !important;
}

::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-scrollbar__wrap::-webkit-scrollbar-thumb:hover,
::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-table__body-wrapper::-webkit-scrollbar-thumb:hover,
::v-deep .purchase-modal-content .el-table .el-scrollbar__wrap::-webkit-scrollbar-thumb:hover,
::v-deep .purchase-modal-content .el-table__body-wrapper::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8 !important;
}

/* 主列表表格滚动条：与耗材产品维护一致（固定粗细，不随 hover 加粗） */
::v-deep .local-modal-content .el-table:not(.apply-detail-table) .el-table__body-wrapper {
  scrollbar-width: thin;
}

/*
 * 明细表：底部横向滚动条 + 合计行（必须放在 5px 通配滚动条规则之后）
 * scoped 内 [data-v-xxx] 优先级高于 unscoped，故在此覆盖
 */
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__body-wrapper {
  overflow: auto !important;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: auto;
  scrollbar-color: #a8a8a8 #f1f1f1;
}

::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__body-wrapper::-webkit-scrollbar,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-body-wrapper::-webkit-scrollbar,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-right::-webkit-scrollbar,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed::-webkit-scrollbar {
  width: 8px !important;
  height: 12px !important;
  -webkit-appearance: none;
  appearance: none;
}

::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__body-wrapper::-webkit-scrollbar:vertical,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-body-wrapper::-webkit-scrollbar:vertical,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-right::-webkit-scrollbar:vertical,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed::-webkit-scrollbar:vertical {
  width: 8px !important;
}

::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__body-wrapper::-webkit-scrollbar:horizontal,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-body-wrapper::-webkit-scrollbar:horizontal,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-right::-webkit-scrollbar:horizontal,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed::-webkit-scrollbar:horizontal {
  height: 12px !important;
}

::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__body-wrapper::-webkit-scrollbar-track,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-body-wrapper::-webkit-scrollbar-track,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-right::-webkit-scrollbar-track,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed::-webkit-scrollbar-track {
  background: #f1f1f1 !important;
  border-radius: 3px !important;
}

::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__body-wrapper::-webkit-scrollbar-thumb,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-body-wrapper::-webkit-scrollbar-thumb,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-right::-webkit-scrollbar-thumb,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed::-webkit-scrollbar-thumb {
  background: #a8a8a8 !important;
  border-radius: 3px !important;
  border: none !important;
  box-shadow: none !important;
  background-image: none !important;
  background-clip: border-box !important;
  min-width: 12px !important;
  min-height: 12px !important;
}

::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__body-wrapper::-webkit-scrollbar-thumb:hover,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-body-wrapper::-webkit-scrollbar-thumb:hover,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-right::-webkit-scrollbar-thumb:hover,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed::-webkit-scrollbar-thumb:hover {
  background: #909090 !important;
  border: none !important;
  box-shadow: none !important;
  background-image: none !important;
}

::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-scrollbar__bar.is-horizontal {
  height: 12px !important;
}

/*
 * RK-添加明细：横向滚动条与修改入库明细表一致（必须放在 5px 细滚动条规则之后）
 */
::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table > .el-table__body-wrapper {
  overflow: auto !important;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: auto;
  scrollbar-color: #a8a8a8 #f1f1f1;
}

::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table > .el-table__body-wrapper::-webkit-scrollbar,
::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed-body-wrapper::-webkit-scrollbar,
::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed-right::-webkit-scrollbar,
::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed::-webkit-scrollbar {
  width: 8px !important;
  height: 12px !important;
  -webkit-appearance: none;
  appearance: none;
}

::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table > .el-table__body-wrapper::-webkit-scrollbar:horizontal,
::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed-body-wrapper::-webkit-scrollbar:horizontal,
::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed-right::-webkit-scrollbar:horizontal,
::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed::-webkit-scrollbar:horizontal {
  height: 12px !important;
}

::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table > .el-table__body-wrapper::-webkit-scrollbar-track,
::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed-body-wrapper::-webkit-scrollbar-track,
::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed-right::-webkit-scrollbar-track,
::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed::-webkit-scrollbar-track {
  background: #f1f1f1 !important;
  border-radius: 3px !important;
}

::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table > .el-table__body-wrapper::-webkit-scrollbar-thumb,
::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed-body-wrapper::-webkit-scrollbar-thumb,
::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed-right::-webkit-scrollbar-thumb,
::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed::-webkit-scrollbar-thumb {
  background: #a8a8a8 !important;
  border-radius: 3px !important;
  border: none !important;
  box-shadow: none !important;
  background-image: none !important;
  background-clip: border-box !important;
  min-width: 12px !important;
  min-height: 12px !important;
}

::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table > .el-table__body-wrapper::-webkit-scrollbar-thumb:hover,
::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed-body-wrapper::-webkit-scrollbar-thumb:hover,
::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed-right::-webkit-scrollbar-thumb:hover,
::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed::-webkit-scrollbar-thumb:hover {
  background: #909090 !important;
  border: none !important;
  box-shadow: none !important;
  background-image: none !important;
}

::v-deep .local-modal-content.apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-scrollbar__bar.is-horizontal {
  height: 12px !important;
}

::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__footer-wrapper,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed .el-table__fixed-footer-wrapper,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-right .el-table__fixed-footer-wrapper {
  position: relative;
  z-index: 30 !important;
  background-color: #f1f5f9 !important;
  box-shadow: none !important;
  overflow: visible !important;
}

::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__footer-wrapper tr,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-footer-wrapper tr {
  height: 38px !important;
}

::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__footer-wrapper td.el-table__cell,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-footer-wrapper td.el-table__cell {
  height: 38px !important;
  min-height: 38px !important;
  padding: 6px 0 !important;
  line-height: 24px !important;
  box-sizing: border-box !important;
  background-color: #f1f5f9 !important;
  color: #f56c6c !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  border-top: 1px solid #e2e8f0 !important;
  border-bottom: none !important;
}

::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__footer-wrapper td.el-table__cell .cell,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-footer-wrapper td.el-table__cell .cell {
  color: #f56c6c !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  line-height: 24px !important;
  text-align: center !important;
}
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__footer-wrapper td.el-table__cell .cell .apply-summary-label,
::v-deep .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-footer-wrapper td.el-table__cell .cell .apply-summary-label {
  color: #303133 !important;
  font-weight: 600 !important;
}

/* 仅弹窗内按钮行，勿影响主列表 list-toolbar 与搜索区之间的留白 */
::v-deep .local-modal-content .mb8{
  margin-top: 0 !important;
  margin-bottom: 8px !important;
}
</style>

<style>
/* 弹窗表头：inline-flex 保证标签与输入框同一行 */
.app-container.inWarehouse-apply-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row .el-form-item {
  margin-bottom: 0;
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
  vertical-align: top;
}

.app-container.inWarehouse-apply-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row .el-form-item__label {
  float: none;
  width: auto !important;
  flex: 0 0 auto;
  text-align: left;
  padding-right: 6px;
  line-height: 28px;
  height: 28px;
  font-size: 13px;
}

.app-container.inWarehouse-apply-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row .el-form-item__content {
  flex: 0 0 auto;
  margin-left: 0 !important;
  line-height: 28px;
}

.app-container.inWarehouse-apply-page .local-modal-content .apply-modal-query-panel .apply-modal-row-delivery-scan .delivery-ref-form-item .el-form-item__label,
.app-container.inWarehouse-apply-page .local-modal-content .apply-modal-query-panel .apply-modal-row-delivery-scan .detail-scan-form-item .el-form-item__label {
  white-space: nowrap;
}

/* 弹窗表头：供应商/仓库/总金额标签红色，不显示 * 号 */
.app-container.inWarehouse-apply-page .local-modal-content .apply-modal-query-panel .el-form-item.apply-modal-label-required .el-form-item__label {
  color: #f56c6c !important;
}
.app-container.inWarehouse-apply-page .local-modal-content .apply-modal-query-panel .el-form-item.apply-modal-label-required.is-required .el-form-item__label::before {
  content: none !important;
  display: none !important;
}

/* 添加入库弹窗：有效期列单元格允许换行展示 */
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .el-table td.detail-col-date .cell {
  white-space: normal;
  word-break: break-word;
  vertical-align: middle;
  padding-top: 4px;
  padding-bottom: 4px;
}
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .el-table td.detail-col-date .detail-date-expiry .el-input__prefix,
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .el-table td.detail-col-date .detail-date-expiry .el-input__suffix {
  display: none !important;
}
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .el-table td.detail-col-date .detail-date-expiry .el-input__inner {
  padding-left: 6px !important;
  padding-right: 6px !important;
}

/* 添加入库弹窗：批号列单行输入（列宽不变，输入框铺满单元格） */
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .el-table td.detail-col-batch .cell {
  vertical-align: middle;
  padding-top: 4px;
  padding-bottom: 4px;
  padding-left: 4px;
  padding-right: 4px;
}
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .el-table td.detail-col-batch .detail-batch-input {
  width: 100% !important;
  max-width: 100% !important;
}
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .el-table td.detail-col-batch .detail-batch-input .el-input__inner {
  padding-left: 6px;
  padding-right: 6px;
}

/* 日期列：有值时隐藏灰色占位符 */
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .el-table .el-date-editor.detail-date-has-value .el-input__inner::placeholder,
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .el-table .el-date-editor.detail-date-has-value .el-input__inner::-webkit-input-placeholder {
  color: transparent !important;
  opacity: 0 !important;
}
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .el-table td.detail-col-begin-date .cell {
  vertical-align: middle;
  padding-top: 4px;
  padding-bottom: 4px;
  padding-left: 4px;
  padding-right: 4px;
  overflow: visible;
}
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .el-table td.detail-col-begin-date .detail-date-begin .el-input__prefix,
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .el-table td.detail-col-begin-date .detail-date-begin .el-input__suffix {
  display: none !important;
}
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .el-table td.detail-col-begin-date .detail-date-begin .el-input__inner {
  overflow: visible;
  text-overflow: clip;
  padding-left: 6px !important;
  padding-right: 6px !important;
  text-align: left !important;
}

/* 生产日期/有效期校验失败：字体红色 + 边框红光 */
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .el-table .detail-date-invalid .el-input__inner,
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .el-table .detail-date-invalid.el-input .el-input__inner,
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .el-table .detail-date-text-input.detail-date-invalid .el-input__inner {
  color: #F53F3F !important;
  -webkit-text-fill-color: #F53F3F !important;
  caret-color: #F53F3F !important;
  border-color: #F53F3F !important;
  box-shadow: 0 0 0 2px rgba(245, 63, 63, 0.28) !important;
}
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .el-table .detail-date-text-input.detail-date-invalid .el-input__inner:focus,
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .el-table .detail-date-invalid .el-input__inner:focus {
  border-color: #F53F3F !important;
  box-shadow: 0 0 0 3px rgba(245, 63, 63, 0.35) !important;
}

/* 明细表合计行：与表头同高、同色 */
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__footer-wrapper,
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed .el-table__fixed-footer-wrapper,
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-right .el-table__fixed-footer-wrapper {
  background-color: #f1f5f9 !important;
  border-bottom: none !important;
}
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__footer-wrapper tr,
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-footer-wrapper tr {
  height: 38px !important;
}
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__footer-wrapper td,
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-footer-wrapper td,
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__footer-wrapper td.el-table__cell,
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-footer-wrapper td.el-table__cell {
  height: 38px !important;
  min-height: 38px !important;
  padding: 6px 0 !important;
  line-height: 24px !important;
  box-sizing: border-box !important;
  background-color: #f1f5f9 !important;
  color: #f56c6c !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  border-top: 1px solid #e2e8f0 !important;
  border-bottom: none !important;
  border-left: none !important;
  border-right: none !important;
}
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__footer-wrapper td .cell,
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-footer-wrapper td .cell {
  color: #f56c6c !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  line-height: 24px !important;
  text-align: center !important;
}
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__footer-wrapper tr td:first-child,
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-footer-wrapper tr td:first-child {
  border-left: 1px solid #e2e8f0 !important;
}
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__footer-wrapper tr td:last-child,
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-footer-wrapper tr td:last-child {
  border-right: 1px solid #e2e8f0 !important;
}
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__footer-wrapper td .cell:empty,
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-footer-wrapper td .cell:empty {
  padding: 0;
}
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__footer-wrapper td .cell .apply-summary-label,
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-footer-wrapper td .cell .apply-summary-label {
  color: #303133 !important;
  font-weight: 600 !important;
}
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-footer-wrapper td.el-table-column--selection .cell {
  font-size: 0;
}

/* 弹窗「打印」：实心灰底，避免白底/透明看不清 */
.app-container.inWarehouse-apply-page .local-modal-content .apply-modal-print-btn.el-button {
  background: #e2e8f0 !important;
  border: 1px solid #94a3b8 !important;
  color: #334155 !important;
}
.app-container.inWarehouse-apply-page .local-modal-content .apply-modal-print-btn.el-button:hover,
.app-container.inWarehouse-apply-page .local-modal-content .apply-modal-print-btn.el-button:focus {
  background: #cbd5e1 !important;
  border-color: #64748b !important;
  color: #0f172a !important;
}
.app-container.inWarehouse-apply-page .local-modal-content .apply-modal-print-btn.el-button.is-disabled,
.app-container.inWarehouse-apply-page .local-modal-content .apply-modal-print-btn.el-button.is-disabled:hover {
  background: #e2e8f0 !important;
  border-color: #cbd5e1 !important;
  color: #94a3b8 !important;
  opacity: 1 !important;
}

/* 批次号：完整展示，自动换行 */
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .el-table td.detail-col-batch-no .cell {
  white-space: normal;
  word-break: break-all;
  vertical-align: middle;
  padding-top: 4px;
  padding-bottom: 4px;
}
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .el-table td.detail-col-batch-no .detail-batch-no-cell {
  display: block;
  width: 100%;
  line-height: 1.35;
  word-break: break-all;
  white-space: pre-wrap;
  text-align: center;
}

/* 名称、规格、型号、生产厂家：左上对齐，最多两行；列可拖拽加宽 */
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .el-table tbody td.el-table__cell {
  padding: 4px 0 !important;
  height: 34px !important;
  box-sizing: border-box !important;
}
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .el-table tbody td {
  vertical-align: middle;
}
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .el-table tbody td.el-table__cell > .cell {
  line-height: 20px !important;
}
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .el-table td.detail-col-text-wrap .cell {
  vertical-align: top;
  text-align: left;
  white-space: normal;
  word-break: break-word;
  padding: 4px 6px;
}
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .el-table td.detail-col-text-wrap .detail-text-cell-2line {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  word-break: break-word;
  line-height: 1.35;
  max-height: calc(1.35em * 2 + 2px);
}
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .el-table thead th.el-table__cell {
  padding: 6px 0 !important;
}
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .el-table:not(.apply-detail-table) .el-table__footer-wrapper td,
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .el-table:not(.apply-detail-table) .el-table__fixed-footer-wrapper td {
  padding-top: 6px !important;
  padding-bottom: 6px !important;
  background-color: #f8fafc !important;
  border-bottom: 1px solid #e2e8f0 !important;
}

.app-container.inWarehouse-apply-page .local-modal-content.apply-modal-root-content {
  position: relative;
  overflow: hidden;
}

/* 弹窗打开时去掉容器底边距，避免底部多出一截灰边 */
.app-container.inWarehouse-apply-page.is-modal-open {
  padding-bottom: 0 !important;
}

/* 外扩抵消 container 边距；底边与顶边同样外扩，四周灰边均为 8px（不含 RK 嵌套层） */
.app-container.inWarehouse-apply-page .local-modal-mask:not(.material-filter-mask--nested) {
  left: -8px;
  right: -8px;
  top: -8px;
  bottom: -8px;
  width: auto;
  position: absolute;
  align-items: stretch;
  justify-content: stretch;
  padding: 8px;
  box-sizing: border-box;
  overflow: hidden;
}

/* RK 嵌套打开：去掉父遮罩 8px 内边距，标题贴齐主内容区顶边 */
.app-container.inWarehouse-apply-page .local-modal-mask.is-nested-material-open:not(.material-filter-mask--nested) {
  padding: 0 !important;
}

.app-container.inWarehouse-apply-page .local-modal-mask > .local-modal-content,
.app-container.inWarehouse-apply-page .local-modal-content.apply-modal-root-content.is-nested-open {
  overflow: hidden !important;
}

.app-container.inWarehouse-apply-page .local-modal-mask .local-modal-content.apply-modal-root-content {
  width: 100% !important;
  max-width: 100% !important;
  min-width: 0 !important;
  min-height: 0 !important;
  height: 100% !important;
  max-height: 100% !important;
  border-radius: 6px !important;
  box-shadow: 0 8px 28px rgba(0, 0, 0, 0.18);
  box-sizing: border-box;
}

.app-container.inWarehouse-apply-page .local-modal-mask.is-nested-material-open .local-modal-content.apply-modal-root-content {
  border-radius: 0 !important;
  box-shadow: none !important;
}

/* RK-添加明细：铺满父遮罩（含原 8px 灰边区域），标题贴顶 */
.app-container.inWarehouse-apply-page .apply-modal-root-content > .material-filter-mask.material-filter-mask--nested {
  position: absolute !important;
  left: 0 !important;
  right: 0 !important;
  top: 0 !important;
  bottom: 0 !important;
  width: auto !important;
  height: auto !important;
  max-height: none !important;
  margin: 0 !important;
  padding: 0 !important;
  background: #fff !important;
  box-sizing: border-box;
  z-index: 3100;
  overflow: hidden;
  border-radius: 0;
  display: flex;
  align-items: stretch;
  justify-content: stretch;
}

/* RK-添加明细：标题栏与修改入库一致 */
.app-container.inWarehouse-apply-page .apply-modal-root-content > .material-filter-mask.material-filter-mask--nested .modal-header {
  padding: 6px 8px !important;
  background: #EBEEF5 !important;
  min-height: 40px !important;
  border-bottom: 1px solid #EBEEF5 !important;
}

.app-container.inWarehouse-apply-page .apply-modal-root-content > .material-filter-mask.material-filter-mask--nested .modal-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  line-height: 1.4;
}

html body .app-container.inWarehouse-apply-page .apply-modal-root-content > .material-filter-mask.material-filter-mask--nested > .local-modal-content.material-filter-modal--nested.apply-inbound-nested-modal {
  width: 100% !important;
  height: 100% !important;
  max-height: 100% !important;
  min-height: 0 !important;
  border-radius: 0 !important;
  box-shadow: none !important;
  overflow: hidden !important;
  display: flex !important;
  flex-direction: column !important;
}

.app-container.inWarehouse-apply-page .apply-modal-root-content > .material-filter-mask.material-filter-mask--nested > .material-filter-modal--nested {
  width: 100%;
  height: 100%;
  max-height: 100%;
  min-height: 0;
  overflow: hidden !important;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
}

/* 标题行贴顶：flex 首行固定，不随表体滚动 */
.app-container.inWarehouse-apply-page .apply-modal-root-content > .modal-header,
.app-container.inWarehouse-apply-page .apply-modal-root-content > .material-filter-mask.material-filter-mask--nested .modal-header {
  position: relative;
  top: 0;
  z-index: 40;
  flex: 0 0 auto;
  margin: 0;
}

/* RK-添加明细：标题栏下、查询区与按钮行留白（与修改入库一致） */
.app-container.inWarehouse-apply-page .apply-inbound-nested-modal > .material-filter-form.modal-form-compact {
  padding: 8px 0 12px !important;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.app-container.inWarehouse-apply-page .apply-inbound-nested-modal .apply-modal-toolbar.list-toolbar {
  margin-top: 4px !important;
  margin-bottom: 4px !important;
  padding: 8px 14px !important;
  background: #fff !important;
  border-radius: 0 !important;
  border-left: none !important;
  border-right: none !important;
  border-top: 1px solid #e8ecf1 !important;
  border-bottom: 1px solid #e8ecf1 !important;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03) !important;
}

/* RK-添加明细：明细框铺满剩余高度（分页在面板内，勿再留底边距） */
.app-container.inWarehouse-apply-page .apply-inbound-nested-modal .material-filter-form > .apply-table-panel {
  flex: 1 1 auto;
  min-height: 0;
  margin-bottom: 0;
}

.app-container.inWarehouse-apply-page .apply-inbound-nested-modal .apply-table-panel > .apply-main-table {
  margin-top: 0;
  flex: 0 0 auto;
  border-radius: 10px 10px 0 0;
  box-shadow: none;
  margin-bottom: 0;
}

/* RK-添加明细：横向滚动条与修改入库 apply-detail-table 完全一致 */
html body .app-container.inWarehouse-apply-page .apply-inbound-nested-modal .apply-table-panel > .apply-main-table > .el-table__body-wrapper {
  z-index: 2;
  overflow: auto !important;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
}

html body .app-container.inWarehouse-apply-page .apply-inbound-nested-modal .apply-table-panel > .apply-main-table > .el-table__body-wrapper::-webkit-scrollbar,
html body .app-container.inWarehouse-apply-page .apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed-body-wrapper::-webkit-scrollbar,
html body .app-container.inWarehouse-apply-page .apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed-right::-webkit-scrollbar,
html body .app-container.inWarehouse-apply-page .apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed::-webkit-scrollbar {
  width: 8px !important;
  height: 12px !important;
}

html body .app-container.inWarehouse-apply-page .apply-inbound-nested-modal .apply-table-panel > .apply-main-table > .el-table__body-wrapper::-webkit-scrollbar:horizontal,
html body .app-container.inWarehouse-apply-page .apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed-body-wrapper::-webkit-scrollbar:horizontal,
html body .app-container.inWarehouse-apply-page .apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed-right::-webkit-scrollbar:horizontal,
html body .app-container.inWarehouse-apply-page .apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed::-webkit-scrollbar:horizontal {
  height: 12px !important;
}

html body .app-container.inWarehouse-apply-page .apply-inbound-nested-modal .apply-table-panel > .apply-main-table > .el-table__body-wrapper::-webkit-scrollbar-track,
html body .app-container.inWarehouse-apply-page .apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed-body-wrapper::-webkit-scrollbar-track,
html body .app-container.inWarehouse-apply-page .apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed-right::-webkit-scrollbar-track,
html body .app-container.inWarehouse-apply-page .apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed::-webkit-scrollbar-track {
  background: #f1f1f1 !important;
  border-radius: 3px !important;
}

html body .app-container.inWarehouse-apply-page .apply-inbound-nested-modal .apply-table-panel > .apply-main-table > .el-table__body-wrapper::-webkit-scrollbar-thumb,
html body .app-container.inWarehouse-apply-page .apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed-body-wrapper::-webkit-scrollbar-thumb,
html body .app-container.inWarehouse-apply-page .apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed-right::-webkit-scrollbar-thumb,
html body .app-container.inWarehouse-apply-page .apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed::-webkit-scrollbar-thumb {
  background: #a8a8a8 !important;
  border-radius: 3px !important;
  border: none !important;
  box-shadow: none !important;
  background-image: none !important;
  background-clip: border-box !important;
  min-width: 12px !important;
  min-height: 12px !important;
}

html body .app-container.inWarehouse-apply-page .apply-inbound-nested-modal .apply-table-panel > .apply-main-table > .el-table__body-wrapper::-webkit-scrollbar-thumb:hover,
html body .app-container.inWarehouse-apply-page .apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed-body-wrapper::-webkit-scrollbar-thumb:hover,
html body .app-container.inWarehouse-apply-page .apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed-right::-webkit-scrollbar-thumb:hover,
html body .app-container.inWarehouse-apply-page .apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-table__fixed::-webkit-scrollbar-thumb:hover {
  background: #909090 !important;
}

html body .app-container.inWarehouse-apply-page .apply-inbound-nested-modal .apply-table-panel > .apply-main-table .el-scrollbar__bar.is-horizontal {
  height: 12px !important;
}

/* 明细框与按钮行间距由按钮行 margin-bottom 控制，此处不再负 margin */
.app-container.inWarehouse-apply-page .local-modal-content .apply-modal-table-panel > .table-wrapper > .apply-detail-table {
  border-radius: 10px 10px 0 0;
  box-shadow: none;
  margin-bottom: 0;
}

.app-container.inWarehouse-apply-page .local-modal-content .apply-modal-table-panel > .table-wrapper {
  overflow: hidden;
  border-bottom: none;
}

.app-container.inWarehouse-apply-page .local-modal-content > .el-form,
.app-container.inWarehouse-apply-page .local-modal-content .el-form.modal-form-compact {
  padding-top: 4px !important;
  padding-bottom: 0 !important;
}

.app-container.inWarehouse-apply-page .local-modal-content .apply-modal-toolbar.list-toolbar {
  flex: 0 0 auto;
  margin-top: 4px !important;
  margin-bottom: 4px !important;
  margin-left: 0 !important;
  margin-right: 0 !important;
  width: 100% !important;
  max-width: 100% !important;
  border-radius: 0;
  border-left: none;
  border-right: none;
}

.app-container.inWarehouse-apply-page .local-modal-content .apply-modal-table-panel {
  margin-left: 0 !important;
  margin-right: 0 !important;
  width: 100% !important;
  max-width: 100% !important;
  border-radius: 0;
  border-left: none;
  border-right: none;
  overflow: visible;
}

/* 弹窗明细表头：与主列表一致 */
/* 明细表头：对齐耗材档案 material-main-table（有无排序同一水平线，不改排序组件结构） */
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__header-wrapper th,
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__header-wrapper th.el-table__cell,
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-header-wrapper th,
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-header-wrapper th.el-table__cell,
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-right-header-wrapper th,
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-right-header-wrapper th.el-table__cell {
  background-color: #f1f5f9 !important;
  color: #334155 !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  letter-spacing: 0.02em;
  border-right-color: #e2e8f0 !important;
  border-bottom-color: #e2e8f0 !important;
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  height: 42px !important;
  vertical-align: middle !important;
}

.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__header-wrapper th .cell,
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-header-wrapper th .cell,
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-right-header-wrapper th .cell {
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  color: #334155 !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  text-align: center !important;
  height: 42px !important;
  line-height: 20px !important;
  padding-left: 6px !important;
  padding-right: 6px !important;
  box-sizing: border-box !important;
  vertical-align: middle !important;
  white-space: nowrap !important;
}
/* 排序图标保持 Element 默认尺寸与位置，仅靠 flex 与无排序标题齐平 */
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .caret-wrapper {
  height: 34px !important;
  width: 24px !important;
  flex-shrink: 0;
  vertical-align: middle !important;
}
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .sort-caret {
  left: 7px !important;
}
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .sort-caret.ascending {
  border-bottom-color: rgba(48, 49, 51, 0.35);
  top: 5px !important;
}
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .sort-caret.descending {
  border-top-color: rgba(48, 49, 51, 0.35);
  bottom: 7px !important;
}
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .ascending .sort-caret.ascending {
  border-bottom-color: #2563EB;
}
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .descending .sort-caret.descending {
  border-top-color: #2563EB;
}
/* 数量/金额/批号/有效期/生产日期 表头色（label-class-name → th.detail-th-accent） */
html body .app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table th.detail-th-accent,
html body .app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table th.detail-th-accent.el-table__cell,
html body .app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table th.detail-th-accent .cell {
  color: #513AEF !important;
}

/* 单据状态列表头不换行 */
.app-container.inWarehouse-apply-page .apply-main-table thead th:nth-child(9) .cell {
  white-space: nowrap !important;
}

/* 主列表：表头/行高对齐耗材产品档案 material-main-table（42px；有无排序同一水平线） */
html body .app-container.inWarehouse-apply-page .apply-main-table .el-table__header-wrapper th,
html body .app-container.inWarehouse-apply-page .apply-main-table .el-table__header-wrapper th.el-table__cell,
html body .app-container.inWarehouse-apply-page .apply-main-table .el-table__fixed-header-wrapper th,
html body .app-container.inWarehouse-apply-page .apply-main-table .el-table__fixed-header-wrapper th.el-table__cell,
html body .app-container.inWarehouse-apply-page .apply-main-table .el-table__fixed-right-header-wrapper th,
html body .app-container.inWarehouse-apply-page .apply-main-table .el-table__fixed-right-header-wrapper th.el-table__cell {
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  height: 42px !important;
  vertical-align: middle !important;
  box-sizing: border-box !important;
}
html body .app-container.inWarehouse-apply-page .apply-main-table .el-table__header-wrapper th .cell,
html body .app-container.inWarehouse-apply-page .apply-main-table .el-table__fixed-header-wrapper th .cell,
html body .app-container.inWarehouse-apply-page .apply-main-table .el-table__fixed-right-header-wrapper th .cell {
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  height: 42px !important;
  line-height: 20px !important;
  padding-left: 6px !important;
  padding-right: 6px !important;
  box-sizing: border-box !important;
  vertical-align: middle !important;
  white-space: nowrap !important;
}
/* 明细框「供应商 / 仓库 / 金额」表头色（须在通用表头色之后） */
html body .app-container.inWarehouse-apply-page .apply-main-table .el-table__header-wrapper th.list-th-accent,
html body .app-container.inWarehouse-apply-page .apply-main-table .el-table__header-wrapper th.list-th-accent.el-table__cell,
html body .app-container.inWarehouse-apply-page .apply-main-table .el-table__fixed-header-wrapper th.list-th-accent,
html body .app-container.inWarehouse-apply-page .apply-main-table .el-table__fixed-header-wrapper th.list-th-accent.el-table__cell,
html body .app-container.inWarehouse-apply-page .apply-main-table .el-table__header-wrapper th.list-th-accent .cell,
html body .app-container.inWarehouse-apply-page .apply-main-table .el-table__fixed-header-wrapper th.list-th-accent .cell {
  color: #513AEF !important;
}
/* 排序图标保持 Element 默认尺寸，靠 flex 与「序号」齐平（同耗材档案） */
html body .app-container.inWarehouse-apply-page .apply-main-table .caret-wrapper {
  height: 34px !important;
  width: 24px !important;
  flex-shrink: 0;
  vertical-align: middle !important;
}
html body .app-container.inWarehouse-apply-page .apply-main-table .sort-caret {
  left: 7px !important;
}
html body .app-container.inWarehouse-apply-page .apply-main-table .sort-caret.ascending {
  top: 5px !important;
}
html body .app-container.inWarehouse-apply-page .apply-main-table .sort-caret.descending {
  bottom: 7px !important;
}
html body .app-container.inWarehouse-apply-page .apply-main-table .el-table__body td.el-table__cell,
html body .app-container.inWarehouse-apply-page .apply-main-table .el-table__fixed-body-wrapper td.el-table__cell,
html body .app-container.inWarehouse-apply-page .apply-main-table .el-table__fixed-right .el-table__body td.el-table__cell {
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  height: 42px !important;
  box-sizing: border-box !important;
  vertical-align: middle !important;
}
html body .app-container.inWarehouse-apply-page .apply-main-table .el-table__body td.el-table__cell > .cell,
html body .app-container.inWarehouse-apply-page .apply-main-table .el-table__fixed-body-wrapper td.el-table__cell > .cell,
html body .app-container.inWarehouse-apply-page .apply-main-table .el-table__fixed-right .el-table__body td.el-table__cell > .cell {
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  height: 42px !important;
  line-height: 22px !important;
  padding-left: 6px !important;
  padding-right: 6px !important;
  box-sizing: border-box !important;
}
/* 序号列宽与勾选列一致 */
html body .app-container.inWarehouse-apply-page .apply-main-table th.apply-index-col,
html body .app-container.inWarehouse-apply-page .apply-main-table td.apply-index-col {
  width: 55px !important;
  min-width: 55px !important;
  max-width: 55px !important;
}
/* 入库单号 / 供应商：表头居中，明细左对齐（覆盖 body .cell 的 justify-content:center） */
html body .app-container.inWarehouse-apply-page .apply-main-table td.apply-col-billno.el-table__cell > .cell,
html body .app-container.inWarehouse-apply-page .apply-main-table .el-table__body td.apply-col-billno > .cell,
html body .app-container.inWarehouse-apply-page .apply-main-table .el-table__fixed-body-wrapper td.apply-col-billno > .cell,
html body .app-container.inWarehouse-apply-page .apply-main-table td.apply-col-supplier.el-table__cell > .cell,
html body .app-container.inWarehouse-apply-page .apply-main-table .el-table__body td.apply-col-supplier > .cell,
html body .app-container.inWarehouse-apply-page .apply-main-table .el-table__fixed-body-wrapper td.apply-col-supplier > .cell {
  justify-content: flex-start !important;
  text-align: left !important;
}
html body .app-container.inWarehouse-apply-page .apply-main-table th.apply-col-billno .cell,
html body .app-container.inWarehouse-apply-page .apply-main-table th.apply-col-supplier .cell {
  justify-content: center !important;
  text-align: center !important;
}
html body .app-container.inWarehouse-apply-page .apply-main-table td.apply-col-billno .el-button--text {
  justify-content: flex-start !important;
  padding-left: 0 !important;
  padding-right: 0 !important;
}
/* 明细框底部：对齐耗材档案——滚动条可见，分页在条下方留约 8px */
html body .app-container.inWarehouse-apply-page .apply-table-panel > .apply-main-table {
  margin-bottom: 0 !important;
  overflow: visible !important;
}
html body .app-container.inWarehouse-apply-page .apply-main-table::before,
html body .app-container.inWarehouse-apply-page .apply-main-table::after {
  display: none !important;
  content: none !important;
  height: 0 !important;
  border: none !important;
}
/* 表体（含横向滚动条）必须压过分页白底，否则 -margin 会把滚动条盖没 */
html body .app-container.inWarehouse-apply-page .apply-main-table .el-table__body-wrapper {
  z-index: 5 !important;
  overflow: auto !important;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
  position: relative !important;
}
html body .app-container.inWarehouse-apply-page .apply-main-table .el-table__body-wrapper::-webkit-scrollbar,
html body .app-container.inWarehouse-apply-page .apply-main-table .el-table__fixed-body-wrapper::-webkit-scrollbar,
html body .app-container.inWarehouse-apply-page .apply-main-table .el-table__fixed-right::-webkit-scrollbar,
html body .app-container.inWarehouse-apply-page .apply-main-table .el-table__fixed::-webkit-scrollbar {
  width: 8px !important;
  height: 12px !important;
}
html body .app-container.inWarehouse-apply-page .apply-main-table .el-table__body-wrapper::-webkit-scrollbar:horizontal,
html body .app-container.inWarehouse-apply-page .apply-main-table .el-table__fixed-body-wrapper::-webkit-scrollbar:horizontal,
html body .app-container.inWarehouse-apply-page .apply-main-table .el-table__fixed-right::-webkit-scrollbar:horizontal,
html body .app-container.inWarehouse-apply-page .apply-main-table .el-table__fixed::-webkit-scrollbar:horizontal {
  height: 12px !important;
}
html body .app-container.inWarehouse-apply-page .apply-main-table .el-scrollbar__bar.is-horizontal {
  height: 12px !important;
  z-index: 6 !important;
  display: block !important;
}
/* 页容器顶/底留白与搜索区上方一致（8px），明细框随 flex 增高 */
html body .app-container.inWarehouse-apply-page {
  padding-top: 8px !important;
  padding-bottom: 8px !important;
  padding-left: 8px !important;
  padding-right: 8px !important;
}
html body .app-container.inWarehouse-apply-page .apply-pagination-wrap,
html body .app-container.inWarehouse-apply-page .apply-pagination-wrap.apply-pager-bar {
  flex: 0 0 auto !important;
  /* 翻页上下留白一致（各 8px） */
  margin: 0 !important;
  padding: 8px 14px !important;
  position: relative !important;
  top: auto !important;
  line-height: 1 !important;
  box-sizing: border-box !important;
  background: #fff !important;
  border: none !important;
  border-top: none !important;
  border-radius: 0 0 10px 10px;
  display: flex !important;
  justify-content: space-between !important;
  align-items: center !important;
  flex-wrap: nowrap !important;
  gap: 0 12px !important;
  min-height: 0 !important;
  height: auto !important;
  max-height: none !important;
  z-index: 2 !important;
  overflow: hidden !important;
}
html body .app-container.inWarehouse-apply-page .apply-pagination-wrap .pagination-summary {
  margin: 0 !important;
  margin-left: 0 !important;
  padding: 0 !important;
  line-height: 28px !important;
  flex: 1 1 auto !important;
  color: #606266;
}
html body .app-container.inWarehouse-apply-page .apply-pagination-wrap .pagination-summary .summary-label,
html body .app-container.inWarehouse-apply-page .apply-pagination-wrap .pagination-summary .summary-text {
  font-weight: 600;
  color: #606266 !important;
}
html body .app-container.inWarehouse-apply-page .apply-pagination-wrap .pagination-summary .summary-amt {
  color: #f56c6c !important;
  font-weight: 600;
}
/* 内层清零，避免 ruoyi/共享的 10px/14px、min-height:52 把下侧撑高 */
html body .app-container.inWarehouse-apply-page .apply-pagination-wrap .pagination-container {
  position: relative !important;
  height: auto !important;
  min-height: 0 !important;
  margin: 0 !important;
  margin-left: auto !important;
  padding: 0 !important;
  background: transparent !important;
  border: none !important;
  box-shadow: none !important;
  display: flex !important;
  align-items: center !important;
  justify-content: flex-end !important;
  overflow: visible !important;
  box-sizing: border-box !important;
  transform: none !important;
}
html body .app-container.inWarehouse-apply-page .apply-pagination-wrap .pagination-container .el-pagination {
  position: static !important;
  float: none !important;
  right: auto !important;
  top: auto !important;
  bottom: auto !important;
  left: auto !important;
  margin: 0 !important;
  padding: 0 !important;
  display: inline-flex !important;
  align-items: center !important;
  height: 28px !important;
  line-height: 28px !important;
  font-weight: normal !important;
}
html body .app-container.inWarehouse-apply-page .apply-pagination-wrap .pagination-container .el-pagination .btn-prev,
html body .app-container.inWarehouse-apply-page .apply-pagination-wrap .pagination-container .el-pagination .btn-next,
html body .app-container.inWarehouse-apply-page .apply-pagination-wrap .pagination-container .el-pagination .el-pager li {
  min-width: 28px !important;
  height: 28px !important;
  line-height: 28px !important;
  margin: 0 3px !important;
  box-sizing: border-box !important;
}
html body .app-container.inWarehouse-apply-page .apply-pagination-wrap .pagination-container .el-pagination .el-pagination__sizes {
  margin-right: 8px !important;
}
html body .app-container.inWarehouse-apply-page .apply-pagination-wrap .pagination-container .el-pagination .el-pagination__sizes .el-input__inner {
  height: 28px !important;
  line-height: 28px !important;
}
html body .app-container.inWarehouse-apply-page .apply-pagination-wrap .pagination-container .el-pagination .el-pagination__total {
  margin-right: 8px !important;
  line-height: 28px !important;
}
html body .app-container.inWarehouse-apply-page .apply-pagination-wrap .pagination-container .el-pagination .el-pagination__jump {
  margin-left: 8px !important;
  margin-right: 0 !important;
  line-height: 28px !important;
}
html body .app-container.inWarehouse-apply-page .apply-pagination-wrap .pagination-container .el-pagination .el-pagination__editor .el-input__inner {
  height: 28px !important;
  line-height: 28px !important;
}

/* 序号列表头不换行 */
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table thead th:nth-child(2) .cell {
  white-space: nowrap !important;
}

/* 单位列表头不换行 */
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table thead th:nth-child(7) .cell {
  white-space: nowrap !important;
}

/* 弹窗明细表滚动条：与到货验收主列表一致（横向 12px，固定粗细） */
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__body-wrapper {
  z-index: 2;
  overflow: auto !important;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
}

.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__body-wrapper::-webkit-scrollbar,
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-body-wrapper::-webkit-scrollbar,
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-right::-webkit-scrollbar,
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed::-webkit-scrollbar {
  width: 8px !important;
  height: 12px !important;
}

.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__body-wrapper::-webkit-scrollbar:vertical,
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-body-wrapper::-webkit-scrollbar:vertical,
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-right::-webkit-scrollbar:vertical,
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed::-webkit-scrollbar:vertical {
  width: 8px !important;
}

.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__body-wrapper::-webkit-scrollbar:horizontal,
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-body-wrapper::-webkit-scrollbar:horizontal,
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-right::-webkit-scrollbar:horizontal,
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed::-webkit-scrollbar:horizontal {
  height: 12px !important;
}

.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__body-wrapper::-webkit-scrollbar-track,
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-body-wrapper::-webkit-scrollbar-track,
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-right::-webkit-scrollbar-track,
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed::-webkit-scrollbar-track {
  background: #f1f1f1 !important;
  border-radius: 3px !important;
}

.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__body-wrapper::-webkit-scrollbar-thumb,
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-body-wrapper::-webkit-scrollbar-thumb,
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-right::-webkit-scrollbar-thumb,
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed::-webkit-scrollbar-thumb {
  background: #a8a8a8 !important;
  border-radius: 3px !important;
  border: none !important;
  box-shadow: none !important;
  background-image: none !important;
  background-clip: border-box !important;
  min-width: 12px !important;
  min-height: 12px !important;
}

.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__body-wrapper::-webkit-scrollbar-thumb:hover,
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-body-wrapper::-webkit-scrollbar-thumb:hover,
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-right::-webkit-scrollbar-thumb:hover,
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed::-webkit-scrollbar-thumb:hover {
  background: #909090 !important;
  border: none !important;
  box-shadow: none !important;
  background-image: none !important;
}

.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-scrollbar__bar.is-vertical {
  width: 6px !important;
}

.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-scrollbar__bar.is-horizontal {
  height: 12px !important;
}

.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-scrollbar__thumb {
  min-width: 2px !important;
  min-height: 4px !important;
  width: 2px !important;
  height: 4px !important;
  max-width: 2px !important;
  max-height: 4px !important;
}

.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__body-wrapper .el-scrollbar__bar,
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-right .el-scrollbar__bar {
  z-index: 13 !important;
  position: relative;
}

/* 明细表勾选列 sticky：与到货验收主列表一致，避免 fixed 列导致表头全选框/行高亮失效 */
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table.el-table {
  position: relative;
}

.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table th.apply-select-col,
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table td.apply-select-col,
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table th.el-table-column--selection,
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table td.el-table-column--selection {
  position: sticky !important;
  left: 0 !important;
  z-index: 4;
  box-sizing: border-box !important;
}

.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table td.apply-select-col,
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table td.el-table-column--selection {
  background-color: #fff !important;
  border-right: 1px solid #e2e8f0;
}

.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table th.apply-select-col,
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table th.el-table-column--selection {
  z-index: 6;
  background-color: #f1f5f9 !important;
  border-right: 1px solid #e2e8f0;
}

/* 序号列：与勾选列同宽(60)，紧贴勾选列右侧 sticky */
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table th.apply-index-col,
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table td.apply-index-col {
  position: sticky !important;
  left: 60px !important;
  z-index: 3;
  box-sizing: border-box !important;
  width: 60px !important;
  min-width: 60px !important;
  max-width: 60px !important;
}
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table td.apply-index-col {
  background-color: #fff !important;
  border-right: 1px solid #e2e8f0;
}
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table th.apply-index-col {
  z-index: 5;
  background-color: #f1f5f9 !important;
  border-right: 1px solid #e2e8f0;
  color: #334155 !important;
}
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table th.apply-index-col .cell {
  color: #334155 !important;
  font-weight: 600 !important;
  padding-left: 0 !important;
  padding-right: 0 !important;
}
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__footer-wrapper td.apply-index-col {
  position: sticky !important;
  left: 60px !important;
  z-index: 4;
  background-color: #f1f5f9 !important;
  border-right: 1px solid #e2e8f0;
}

/* 明细表：悬停 / 勾选行高亮（覆盖勾选列白底，对齐主列表） */
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__body tr > td,
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__body tr > td .cell {
  transition: none !important;
}
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__body tr:hover > td,
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__body tr:hover > td .cell,
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__body tr:hover > td.apply-select-col,
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__body tr:hover > td.el-table-column--selection,
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__body tr:hover > td.apply-index-col,
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__body tr.hover-row > td,
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__body tr.hover-row > td .cell,
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__body tr.hover-row > td.apply-select-col,
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__body tr.hover-row > td.el-table-column--selection,
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__body tr.hover-row > td.apply-index-col {
  background-color: #D6EBFF !important;
}
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected > td,
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected > td .cell,
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected > td.apply-select-col,
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected > td.el-table-column--selection,
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected > td.apply-index-col {
  background-color: #B8DAFF !important;
}
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected:hover > td,
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected:hover > td .cell,
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected:hover > td.apply-select-col,
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected:hover > td.el-table-column--selection,
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected:hover > td.apply-index-col,
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected.hover-row > td,
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected.hover-row > td .cell {
  background-color: #A0CBFF !important;
}

.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table th.el-table-column--selection .cell,
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table th.apply-select-col .cell {
  overflow: visible !important;
}

.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table th.el-table-column--selection .el-checkbox,
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table td.el-table-column--selection .el-checkbox {
  display: inline-block !important;
  visibility: visible !important;
}

/* 明细表操作列 sticky 右侧：横向滚动条盖住操作列，与左侧勾选列一致；表头「操作」正常显示 */
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table th.apply-action-col,
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table td.apply-action-col {
  position: sticky !important;
  z-index: 3;
  box-sizing: border-box !important;
}
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table td.apply-action-col {
  right: 0 !important;
  background-color: #fff !important;
  border-left: 1px solid #e2e8f0;
}
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table th.apply-action-col {
  right: 0 !important;
  z-index: 5;
  background-color: #f1f5f9 !important;
  border-left: 1px solid #e2e8f0;
  color: #334155 !important;
}
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table th.apply-action-col .cell {
  color: #334155 !important;
  font-weight: 600 !important;
  text-align: center !important;
  visibility: visible !important;
  opacity: 1 !important;
}
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__footer-wrapper td.apply-action-col {
  position: sticky !important;
  right: 0 !important;
  z-index: 4;
  background-color: #f1f5f9 !important;
  border-left: 1px solid #e2e8f0;
}
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__footer-wrapper td.apply-select-col,
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__footer-wrapper td.el-table-column--selection {
  position: sticky !important;
  left: 0 !important;
  z-index: 4;
  background-color: #f1f5f9 !important;
}
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__body tr:hover > td.apply-action-col,
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__body tr.hover-row > td.apply-action-col {
  background-color: #D6EBFF !important;
}
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected > td.apply-action-col {
  background-color: #B8DAFF !important;
}
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected:hover > td.apply-action-col,
.app-container.inWarehouse-apply-page .local-modal-content .apply-detail-table .el-table__body tr.apply-row-selected.hover-row > td.apply-action-col {
  background-color: #A0CBFF !important;
}

/* 合计行贴底：盖住卡片底部空白与边框 */
.app-container.inWarehouse-apply-page .local-modal-content .apply-modal-table-panel .apply-detail-table > .el-table__footer-wrapper {
  margin-bottom: 0 !important;
  padding-bottom: 2px !important;
  background-color: #f1f5f9 !important;
  box-shadow: 0 12px 0 #f1f5f9 !important;
}

/*
 * Element UI 2.x：show-summary 无数据时表尾被 v-show 隐藏，滚动条易与合计行错位。
 * 强制显示表尾，横向滚动条固定在表体与合计之间。
 */
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .el-table .el-table__footer-wrapper,
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .el-table .el-table__fixed .el-table__fixed-footer-wrapper,
.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .el-table .el-table__fixed-right .el-table__fixed-footer-wrapper {
  display: block !important;
  visibility: visible !important;
  opacity: 1 !important;
}

.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .el-table .el-table__footer-wrapper {
  position: relative;
  z-index: 30 !important;
}

.app-container.inWarehouse-apply-page .local-modal-content .modal-detail-section .el-table .el-table__fixed-footer-wrapper {
  z-index: 31 !important;
}

.json-viewer-pre {
  max-height: 520px;
  overflow: auto;
  margin: 0;
  background: #f7f8fa;
  border: 1px solid #ebeef5;
  border-radius: 4px;
  padding: 10px;
}

/* 明细变更记录：挂在页面内容框内右侧，不遮顶栏 */
.app-container.inWarehouse-apply-page .entry-change-log-drawer-mask {
  position: absolute;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.35);
  z-index: 30;
  display: flex;
  justify-content: flex-end;
}
.app-container.inWarehouse-apply-page .entry-change-log-drawer-panel {
  width: 720px;
  max-width: 92%;
  height: 100%;
  background: #fff;
  display: flex;
  flex-direction: column;
  box-shadow: -2px 0 12px rgba(0, 0, 0, 0.12);
}
.app-container.inWarehouse-apply-page .entry-change-log-drawer-header {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px;
  border-bottom: 1px solid #ebeef5;
}
.app-container.inWarehouse-apply-page .entry-change-log-drawer-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}
.app-container.inWarehouse-apply-page .entry-change-log-drawer-close {
  font-size: 16px;
  color: #909399;
  cursor: pointer;
}
.app-container.inWarehouse-apply-page .entry-change-log-drawer-close:hover {
  color: #409EFF;
}
.app-container.inWarehouse-apply-page .entry-change-log-drawer-body {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  padding: 12px 16px;
  box-sizing: border-box;
}
.app-container.inWarehouse-apply-page .entry-change-log-drawer-footer {
  flex-shrink: 0;
  padding: 12px 16px;
  text-align: center;
  border-top: 1px solid #ebeef5;
  background: #fff;
}
</style>
